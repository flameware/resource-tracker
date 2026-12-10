import { eq } from "drizzle-orm"

import { downloadFredSeries, FredError } from "@/lib/prices/fred"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import {
  applyPrices,
  type ApplyResult,
  type PriceObservation,
} from "./apply-prices"
import type { FetchRun } from "./fetch-log"

/** `FRED_API_KEY`가 없다. 수집기와 과거 적재는 이 에러면 FRED만 건너뛰고 다른 출처를 계속한다. */
export class FredKeyMissingError extends FredError {
  override name = "FredKeyMissingError"
  constructor() {
    super("FRED_API_KEY is not set; FRED skipped")
  }
}

export type FredImportOptions = {
  apiKey: string | undefined
  holdLargeMoves: boolean
  fetch?: typeof fetch
}

/** `price_source = 'fred'`인 자원마다 시리즈를 받아 적용한다. 출처 갱신일은 가장 늦은 시리즈 갱신일이다. */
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
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "fred"))

  let sourceUpdatedOn: string | null = null
  const observations: PriceObservation[] = []
  for (const r of linked) {
    const series = await downloadFredSeries(r.series!, apiKey, options.fetch)
    if (!sourceUpdatedOn || series.updatedOn > sourceUpdatedOn) {
      sourceUpdatedOn = series.updatedOn
    }
    for (const v of series.values) observations.push({ resourceId: r.id, ...v })
  }

  const result = await applyPrices(
    observations,
    { source: "fred", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn, result }
}
