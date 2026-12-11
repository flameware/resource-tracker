import { eq } from "drizzle-orm"

import {
  fetchFredObservations,
  fetchFredUpdatedOn,
  FredError,
} from "@/lib/prices/fred"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import {
  applyPrices,
  inTradeUnit,
  noChanges,
  type ApplyResult,
  type PriceObservation,
} from "./apply-prices"
import type { FetchRun } from "./fetch-log"

// 과거 적재는 이 에러면 FRED만 건너뛰고 다른 출처를 계속한다.
export class FredKeyMissingError extends FredError {
  override name = "FredKeyMissingError"
  constructor() {
    super("FRED_API_KEY is not set; FRED skipped")
  }
}

export type FredImportOptions = {
  apiKey: string | undefined
  holdLargeMoves: boolean
  /** 출처 갱신일이 이 날짜와 같으면 이미 반영했으므로 관측값을 받지 않는다. */
  unlessUpdatedOn?: string | null
  fetch?: typeof fetch
}

export async function importFred(
  options: FredImportOptions,
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const { apiKey } = options
  if (!apiKey) throw new FredKeyMissingError()

  const linked = await db
    .select({
      id: schema.resources.id,
      series: schema.resources.priceSeries,
      divisor: schema.resources.priceDivisor,
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "fred"))

  // 출처 갱신일은 가장 늦은 시리즈 갱신일이다.
  let sourceUpdatedOn: string | null = null
  for (const r of linked) {
    const on = await fetchFredUpdatedOn(r.series!, apiKey, options.fetch)
    if (!sourceUpdatedOn || on > sourceUpdatedOn) sourceUpdatedOn = on
  }
  if (sourceUpdatedOn && sourceUpdatedOn === options.unlessUpdatedOn) {
    return {
      sourceUpdatedOn,
      result: noChanges(),
      message: `series last updated ${sourceUpdatedOn} is already applied`,
    }
  }

  const observations: PriceObservation[] = []
  for (const r of linked) {
    const values = await fetchFredObservations(r.series!, apiKey, options.fetch)
    for (const { month, value } of values) {
      observations.push({
        resourceId: r.id,
        month,
        value: inTradeUnit(value, r.divisor),
      })
    }
  }

  const result = await applyPrices(
    observations,
    { source: "fred", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn, result }
}
