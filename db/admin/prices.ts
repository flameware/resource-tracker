/**
 * 관리 화면의 가격 쓰기: B등급 수동 입력과 보류 가격 확정.
 *
 * 수동으로 넣거나 고친 달은 `input_method = 'manual'`이 되고, 수집기(`applyPrices`)는 그 달을
 * 다시 건드리지 않는다.
 */
import { and, asc, desc, eq, lt, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { getDb, type Db } from "../index"
import * as schema from "../schema"

export type ManualPriceInput = {
  resourceId: number
  /** 그 달 1일(`YYYY-MM-01`). */
  month: string
  value: number
  /** 보고서·기사 이름 등. */
  source: string
  /** 같은 연월에 값이 있어도 덮어쓴다. */
  overwrite?: boolean
}

export type ExistingPrice = {
  value: number | null
  status: schema.PriceStatus
  inputMethod: schema.InputMethod
  source: string
}

export type SaveManualPriceResult =
  | { status: "saved"; slug: string }
  | { status: "exists"; existing: ExistingPrice }
  | { status: "not_found" }
  | { status: "not_grade_b" }

export async function saveManualPrice(
  input: ManualPriceInput,
  db: Db = getDb()
): Promise<SaveManualPriceResult> {
  const [resource] = await db
    .select({ slug: schema.resources.slug, grade: schema.resources.grade })
    .from(schema.resources)
    .where(eq(schema.resources.id, input.resourceId))
  if (!resource) return { status: "not_found" }
  if (resource.grade !== "B") return { status: "not_grade_b" }

  return db.transaction(async (tx) => {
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
      return { status: "exists", existing } as const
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
    return { status: "saved", slug: resource.slug } as const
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
  /** 그 앞 가장 가까운 확정 값. */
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
  /** 고쳐 확정할 값. 없으면 저장된 값 그대로 확정한다. */
  value?: number
}

export type ConfirmHeldPriceResult =
  | { status: "confirmed"; slug: string }
  | { status: "not_held" }
  | { status: "value_required" }

/**
 * 보류 가격을 확정한다. 값을 고치면 그 달은 수동 값이 된다 — 수집기가 원래 값으로 되돌리지
 * 않게 하려는 것이다. 출처 표기는 원래 출처를 유지한다.
 */
export async function confirmHeldPrice(
  input: ConfirmHeldPriceInput,
  db: Db = getDb()
): Promise<ConfirmHeldPriceResult> {
  return db.transaction(async (tx) => {
    const [held] = await tx
      .select({ value: schema.prices.value, slug: schema.resources.slug })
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
    if (!held) return { status: "not_held" } as const

    const corrected = input.value !== undefined && input.value !== held.value
    if (!corrected && held.value === null) {
      return { status: "value_required" } as const
    }
    await tx
      .update(schema.prices)
      .set(
        corrected
          ? { status: "confirmed", value: input.value, inputMethod: "manual" }
          : { status: "confirmed" }
      )
      .where(priceKey(input.resourceId, input.month))
    return { status: "confirmed", slug: held.slug } as const
  })
}

function priceKey(resourceId: number, month: string) {
  return and(
    eq(schema.prices.resourceId, resourceId),
    eq(schema.prices.month, month)
  )
}
