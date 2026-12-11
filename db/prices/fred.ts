import { fetchFredObservations, fetchFredUpdatedOn } from "@/lib/prices/fred"

import { getDb, type Db } from "../index"
import {
  applyPrices,
  linkedResources,
  noChanges,
  observationsOf,
  type ApplyResult,
  type PriceObservation,
} from "./apply-prices"
import { SourceKeyMissingError, type FetchRun } from "./fetch-log"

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
  if (!apiKey) throw new SourceKeyMissingError("FRED_API_KEY", "FRED")

  const linked = await linkedResources("fred", db)

  // 출처 갱신일은 가장 늦은 시리즈 갱신일이다.
  let sourceUpdatedOn: string | null = null
  for (const r of linked) {
    const on = await fetchFredUpdatedOn(r.series, apiKey, options.fetch)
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
    const values = await fetchFredObservations(r.series, apiKey, options.fetch)
    observations.push(...observationsOf(r, values))
  }

  const result = await applyPrices(
    observations,
    { source: "fred", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn, result }
}
