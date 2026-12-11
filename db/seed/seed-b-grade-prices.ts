// 연평균은 그해 12월 값으로 넣는다(수동·확정). 목록에서 빠진 자원(자동 수집으로 옮긴 자원)에 이 시드가
// 남긴 행은 지운다 — 수동 값은 자동 수집이 덮어쓰지 않기 때문이다.
import { and, asc, eq, inArray, isNotNull, notInArray, sql } from "drizzle-orm"

import { ANNUAL_AVERAGE } from "@/lib/prices/format"

import type { Db } from "../index"
import * as schema from "../schema"
import {
  B_GRADE_PRICES,
  ESTIMATED_YEAR,
  USGS_MCS_2025,
  USGS_MCS_2026,
} from "./b-grade-prices"

const ANNUAL_SOURCE = `${USGS_MCS_2026.name}, ${ANNUAL_AVERAGE}`
const ESTIMATED_SOURCE = `${ANNUAL_SOURCE}(추정치)`
const MCS_2025_SOURCE = `${USGS_MCS_2025.name}, ${ANNUAL_AVERAGE}`
// 다시 돌릴 때 이 출처의 행만 되돌려, 관리 화면에서 넣은 값은 건드리지 않는다.
const SEED_SOURCES = [ANNUAL_SOURCE, ESTIMATED_SOURCE, MCS_2025_SOURCE]

export function annualPriceSource(year: number): string {
  return year === ESTIMATED_YEAR ? ESTIMATED_SOURCE : ANNUAL_SOURCE
}

export type BGradeSeedResult = {
  resources: number
  prices: number
  removed: number
}

export async function seedBGradePrices(db: Db): Promise<BGradeSeedResult> {
  const resources = await db
    .select({ id: schema.resources.id, symbol: schema.resources.symbol })
    .from(schema.resources)
    .where(
      and(
        eq(schema.resources.kind, "element"),
        inArray(
          schema.resources.symbol,
          B_GRADE_PRICES.map((p) => p.symbol)
        )
      )
    )
  const idBySymbol = new Map(resources.map((r) => [r.symbol, r.id]))

  const rows = B_GRADE_PRICES.flatMap(({ symbol, annual, mcs2025 }) => {
    const resourceId = idBySymbol.get(symbol)
    if (resourceId === undefined) {
      throw new Error(`no resource for ${symbol} — run db:seed first`)
    }
    const row = (year: string, value: number, source: string) => ({
      resourceId,
      month: `${year}-12-01`,
      value,
      source,
      inputMethod: "manual" as const,
      status: "confirmed" as const,
    })
    // 같은 연도가 두 판에 다 있으면 MCS 2026 값을 쓴다.
    const earlier = Object.entries(mcs2025?.annual ?? {}).filter(
      ([year]) => !(Number(year) in annual)
    )
    return [
      ...earlier.map(([year, value]) => row(year, value, MCS_2025_SOURCE)),
      ...Object.entries(annual).map(([year, value]) =>
        row(year, value, annualPriceSource(Number(year)))
      ),
    ]
  })

  const listed = db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(
      and(
        eq(schema.resources.kind, "element"),
        inArray(
          schema.resources.symbol,
          B_GRADE_PRICES.map((p) => p.symbol)
        )
      )
    )
  const removed = await db
    .delete(schema.prices)
    .where(
      and(
        inArray(schema.prices.source, SEED_SOURCES),
        notInArray(schema.prices.resourceId, listed)
      )
    )
    .returning({ resourceId: schema.prices.resourceId })

  await db
    .insert(schema.prices)
    .values(rows)
    .onConflictDoUpdate({
      target: [schema.prices.resourceId, schema.prices.month],
      set: {
        value: sql`excluded.value`,
        source: sql`excluded.source`,
        inputMethod: sql`excluded.input_method`,
        status: sql`excluded.status`,
      },
      setWhere: inArray(schema.prices.source, SEED_SOURCES),
    })

  return {
    resources: idBySymbol.size,
    prices: rows.length,
    removed: removed.length,
  }
}

/**
 * 자동 수집으로 옮겼는데 이 시드의 USGS 연평균 행이 남은 자원(기호, 비원소면 slug). 수동 값은 자동 수집이 덮어쓰지
 * 않으므로, 남아 있으면 과거 적재 뒤에도 그 해 12월이 연평균으로 남는다.
 */
export async function leftoverAnnualPriceResources(db: Db): Promise<string[]> {
  const rows = await db
    .selectDistinct({
      name: sql<string>`coalesce(${schema.resources.symbol}, ${schema.resources.slug})`,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(
      and(
        isNotNull(schema.resources.priceSource),
        inArray(schema.prices.source, SEED_SOURCES)
      )
    )
    .orderBy(asc(sql`1`))
  return rows.map((r) => r.name)
}
