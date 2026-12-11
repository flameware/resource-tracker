/**
 * 월 가격 적용 규칙. 출처와 무관하다 — Pink Sheet, FRED, 과거 적재와 일일 수집기가 함께 쓴다.
 *
 * - 새 연월은 자동 입력으로 넣는다. 값이 비면 보류, 아니면 확정이다. `holdLargeMoves`를 켜면
 *   전월(그 앞의 가장 가까운 값이 있는 달) 대비 50% 넘게 움직인 새 값도 보류한다.
 *   과거 적재는 끄고, 일일 수집기는 켠다.
 * - 이미 있는 자동 값이 바뀌었으면 덮어쓰고 수정 건수를 센다. 수동 값은 건드리지 않는다.
 *   `holdLargeMoves`를 켜면 고쳐진 값도 새 값처럼 다시 검증해 보류할 수 있다. 다만 보류였던 값을
 *   저절로 확정하지는 않는다.
 */
import { and, eq, inArray } from "drizzle-orm"

import type { MonthlyValue } from "@/lib/prices/observations"

import { getDb, type Db } from "../index"
import * as schema from "../schema"

export type PriceObservation = MonthlyValue & { resourceId: number }

export type ApplyOptions = {
  source: string
  holdLargeMoves: boolean
}

export type PriceCounts = {
  inserted: number
  revised: number
  // 새 값과 수정 값 모두
  held: number
}

export type ApplyResult = PriceCounts & {
  changedResourceIds: number[]
}

export const NO_COUNTS: Readonly<PriceCounts> = {
  inserted: 0,
  revised: 0,
  held: 0,
}

export function noChanges(): ApplyResult {
  return { ...NO_COUNTS, changedResourceIds: [] }
}

const LARGE_MOVE = 0.5
const INSERT_CHUNK = 1000

type Stored = {
  value: number | null
  status: schema.PriceStatus
  inputMethod: schema.InputMethod
}

export type LinkedResource = {
  id: number
  series: string
  divisor: number | null
}

export async function linkedResources(
  source: schema.PriceSource,
  db: Db
): Promise<LinkedResource[]> {
  const rows = await db
    .select({
      id: schema.resources.id,
      series: schema.resources.priceSeries,
      divisor: schema.resources.priceDivisor,
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, source))
  return rows.map((r) => ({ ...r, series: r.series! }))
}

export function observationsOf(
  { id, divisor }: LinkedResource,
  values: readonly MonthlyValue[]
): PriceObservation[] {
  return values.map(({ month, value }) => ({
    resourceId: id,
    month,
    value: value === null || divisor === null ? value : value / divisor,
  }))
}

export function isLargeMove(previous: number, value: number): boolean {
  return Math.abs(value / previous - 1) > LARGE_MOVE
}

export async function applyPrices(
  observations: readonly PriceObservation[],
  options: ApplyOptions,
  db: Db = getDb()
): Promise<ApplyResult> {
  const result = noChanges()
  if (observations.length === 0) return result

  const incoming = new Map<number, Map<string, number | null>>()
  for (const o of observations) {
    let months = incoming.get(o.resourceId)
    if (!months) incoming.set(o.resourceId, (months = new Map()))
    months.set(o.month, o.value)
  }

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        resourceId: schema.prices.resourceId,
        month: schema.prices.month,
        value: schema.prices.value,
        status: schema.prices.status,
        inputMethod: schema.prices.inputMethod,
      })
      .from(schema.prices)
      .where(inArray(schema.prices.resourceId, [...incoming.keys()]))
    const existing = new Map<number, Map<string, Stored>>()
    for (const { resourceId, month, ...row } of rows) {
      let months = existing.get(resourceId)
      if (!months) existing.set(resourceId, (months = new Map()))
      months.set(month, row)
    }

    const inserts: (typeof schema.prices.$inferInsert)[] = []
    const revisions: {
      resourceId: number
      month: string
      set: Pick<Stored, "value" | "status">
    }[] = []
    // 화면은 확정 값만 보여 준다. 보류로만 들어가거나 고쳐진 자원은 다시 생성할 필요가 없다.
    const changed = new Set<number>()

    for (const [resourceId, months] of incoming) {
      const before = existing.get(resourceId) ?? new Map<string, Stored>()
      const finalValue = new Map<string, number | null>()
      for (const [month, row] of before) finalValue.set(month, row.value)
      for (const [month, value] of months) {
        if (before.get(month)?.inputMethod !== "manual") {
          finalValue.set(month, value)
        }
      }

      let previous: number | null = null
      for (const month of [...finalValue.keys()].sort()) {
        const value = finalValue.get(month)!
        const statusForNewValue = (): schema.PriceStatus =>
          value === null ||
          (options.holdLargeMoves &&
            previous !== null &&
            isLargeMove(previous, value))
            ? "held"
            : "confirmed"

        if (months.has(month)) {
          const old = before.get(month)
          if (!old) {
            const status = statusForNewValue()
            inserts.push({
              resourceId,
              month,
              value,
              source: options.source,
              inputMethod: "auto",
              status,
            })
            result.inserted++
            if (status === "held") result.held++
            else changed.add(resourceId)
          } else if (old.inputMethod === "auto" && old.value !== value) {
            // 빈 값이 채워지면 새 값처럼 판정한다. 일일 수집기는 고쳐진 값도 다시 검증하되,
            // 통과해도 보류였던 값을 저절로 확정하지는 않는다.
            const recheck = statusForNewValue()
            const status: schema.PriceStatus =
              old.value === null || recheck === "held" ? recheck : old.status
            revisions.push({
              resourceId,
              month,
              set: { value, status },
            })
            result.revised++
            if (status === "held") result.held++
            if (status === "confirmed" || old.status === "confirmed") {
              changed.add(resourceId)
            }
          }
        }
        if (value !== null) previous = value
      }
    }

    result.changedResourceIds = [...changed]
    for (let i = 0; i < inserts.length; i += INSERT_CHUNK) {
      await tx.insert(schema.prices).values(inserts.slice(i, i + INSERT_CHUNK))
    }
    for (const { resourceId, month, set } of revisions) {
      await tx
        .update(schema.prices)
        .set({ value: set.value, status: set.status, source: options.source })
        .where(
          and(
            eq(schema.prices.resourceId, resourceId),
            eq(schema.prices.month, month)
          )
        )
    }
    return result
  })
}
