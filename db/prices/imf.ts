import { parseImf } from "@/lib/prices/imf"

import { getDb, type Db } from "../index"
import {
  applyPrices,
  linkedResources,
  noChanges,
  observationsOf,
  type ApplyResult,
} from "./apply-prices"
import type { FetchRun } from "./fetch-log"

export async function importImf(
  file: Buffer | ArrayBuffer | Uint8Array,
  options: {
    /** 파일 안에는 갱신일이 없어 Last-Modified 날짜를 쓴다. */
    updatedOn: string | null
    holdLargeMoves: boolean
    /** 갱신일이 이 날짜와 같으면 이미 반영한 판이므로 적용하지 않는다. */
    unlessUpdatedOn?: string | null
  },
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const { updatedOn } = options
  if (updatedOn && updatedOn === options.unlessUpdatedOn) {
    return {
      sourceUpdatedOn: updatedOn,
      result: noChanges(),
      message: `file updated on ${updatedOn} is already applied`,
    }
  }

  const linked = await linkedResources("imf", db)
  const series = await parseImf(
    file,
    linked.map((r) => r.series)
  )
  const observations = linked.flatMap((r) =>
    observationsOf(r, series.get(r.series)!)
  )
  const result = await applyPrices(
    observations,
    { source: "imf", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn: updatedOn, result }
}
