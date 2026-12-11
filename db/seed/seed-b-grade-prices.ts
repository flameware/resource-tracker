/**
 * B등급 자원의 초기 가격을 적재한다(#37). 여러 번 돌려도 결과가 같다.
 *
 * 연평균은 그해 12월의 월 가격으로 넣고, 입력 방식은 수동, 상태는 확정이다. 이미 있는 값 중
 * 이 시드가 넣은 것(출처가 같은 것)만 시드대로 되돌린다. 관리 화면에서 넣은 값은 건드리지 않는다.
 * `seedElements`를 먼저 돌려 둔다.
 */
import { and, eq, inArray, sql } from "drizzle-orm"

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
/** 이 시드가 넣은 행의 출처. 다시 돌릴 때 이 출처의 행만 시드대로 되돌린다. */
const SEED_SOURCES = [ANNUAL_SOURCE, ESTIMATED_SOURCE, MCS_2025_SOURCE]

export function annualPriceSource(year: number): string {
  return year === ESTIMATED_YEAR ? ESTIMATED_SOURCE : ANNUAL_SOURCE
}

export type BGradeSeedResult = { resources: number; prices: number }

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

  return { resources: idBySymbol.size, prices: rows.length }
}
