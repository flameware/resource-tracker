import { and, asc, desc, eq, lt, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import { pricePaths, rejected, type MutationResult } from "./mutation-result"

export type ManualPriceInput = {
  resourceId: number
  month: string
  value: number
  source: string
  overwrite?: boolean
}

export type ExistingPrice = {
  value: number | null
  status: schema.PriceStatus
  inputMethod: schema.InputMethod
  source: string
}

export type SaveManualPriceResult =
  MutationResult | { ok: false; error: string; existing: ExistingPrice }

export async function saveManualPrice(
  input: ManualPriceInput,
  db: Db = getDb()
): Promise<SaveManualPriceResult> {
  const [resource] = await db
    .select({
      slug: schema.resources.slug,
      kind: schema.resources.kind,
      grade: schema.resources.grade,
    })
    .from(schema.resources)
    .where(eq(schema.resources.id, input.resourceId))
  if (!resource) return rejected("없는 자원입니다.")
  if (resource.grade !== "B") {
    return rejected("수동 입력은 B등급 자원만 받습니다.")
  }

  return db.transaction(async (tx): Promise<SaveManualPriceResult> => {
    const [existing] = await tx
      .select({
        value: schema.prices.value,
        status: schema.prices.status,
        inputMethod: schema.prices.inputMethod,
        source: schema.prices.source,
      })
      .from(schema.prices)
      .where(priceKey(input.resourceId, input.month))
      .for("update")
    if (existing && !input.overwrite) {
      return {
        ok: false,
        error: "이 달에는 이미 값이 있습니다. 덮어쓸까요?",
        existing,
      }
    }

    const row = {
      value: input.value,
      source: input.source,
      inputMethod: "manual",
      status: "confirmed",
    } as const
    await tx
      .insert(schema.prices)
      .values({ resourceId: input.resourceId, month: input.month, ...row })
      .onConflictDoUpdate({
        target: [schema.prices.resourceId, schema.prices.month],
        set: row,
      })
    return { ok: true, revalidate: pricePaths([resource]) }
  })
}

export type PriceResource = {
  id: number
  slug: string
  nameKo: string
  grade: schema.Grade
  tradeUnit: string | null
}

export async function listManualPriceResources(
  db: Db = getDb()
): Promise<PriceResource[]> {
  return db
    .select({
      id: schema.resources.id,
      slug: schema.resources.slug,
      nameKo: schema.resources.nameKo,
      grade: schema.resources.grade,
      tradeUnit: schema.resources.tradeUnit,
    })
    .from(schema.resources)
    .where(eq(schema.resources.grade, "B"))
    .orderBy(asc(schema.resources.nameKo))
}

export type HeldPrice = {
  resourceId: number
  slug: string
  nameKo: string
  month: string
  value: number | null
  previousValue: number | null
  changeRate: number | null
  source: string
}

export async function listHeldPrices(db: Db = getDb()): Promise<HeldPrice[]> {
  const earlier = alias(schema.prices, "earlier")
  const previous = db
    .select({ value: earlier.value })
    .from(earlier)
    .where(
      and(
        eq(earlier.resourceId, schema.prices.resourceId),
        lt(earlier.month, schema.prices.month),
        eq(earlier.status, "confirmed")
      )
    )
    .orderBy(desc(earlier.month))
    .limit(1)

  const rows = await db
    .select({
      resourceId: schema.prices.resourceId,
      slug: schema.resources.slug,
      nameKo: schema.resources.nameKo,
      month: schema.prices.month,
      value: schema.prices.value,
      previousValue: sql<string | null>`(${previous})`,
      source: schema.prices.source,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(eq(schema.prices.status, "held"))
    .orderBy(asc(schema.resources.nameKo), asc(schema.prices.month))

  return rows.map(({ previousValue: raw, ...row }) => {
    const previousValue = raw === null ? null : Number(raw)
    return {
      ...row,
      previousValue,
      changeRate:
        row.value === null || previousValue === null
          ? null
          : row.value / previousValue - 1,
    }
  })
}

export type ConfirmHeldPriceInput = {
  resourceId: number
  month: string
  value?: number
}

// 값을 고치면 수동 값이 되어 수집기(`applyPrices`)가 되돌리지 않는다. 출처는 원래 출처를 둔다.
export async function confirmHeldPrice(
  input: ConfirmHeldPriceInput,
  db: Db = getDb()
): Promise<MutationResult> {
  return db.transaction(async (tx) => {
    const [held] = await tx
      .select({
        value: schema.prices.value,
        slug: schema.resources.slug,
        kind: schema.resources.kind,
      })
      .from(schema.prices)
      .innerJoin(
        schema.resources,
        eq(schema.resources.id, schema.prices.resourceId)
      )
      .where(
        and(
          priceKey(input.resourceId, input.month),
          eq(schema.prices.status, "held")
        )
      )
      .for("update", { of: schema.prices })
    if (!held) return rejected("이미 확정됐거나 없는 값입니다.")

    const corrected = input.value !== undefined && input.value !== held.value
    if (!corrected && held.value === null) {
      return rejected("빈 값은 값을 넣어야 확정합니다.")
    }
    await tx
      .update(schema.prices)
      .set(
        corrected
          ? { status: "confirmed", value: input.value, inputMethod: "manual" }
          : { status: "confirmed" }
      )
      .where(priceKey(input.resourceId, input.month))
    return { ok: true, revalidate: pricePaths([held]) }
  })
}

function priceKey(resourceId: number, month: string) {
  return and(
    eq(schema.prices.resourceId, resourceId),
    eq(schema.prices.month, month)
  )
}
