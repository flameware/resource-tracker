import { parsePinkSheet } from "@/lib/prices/pink-sheet"

import { getDb, type Db } from "../index"
import {
  applyPrices,
  linkedResources,
  noChanges,
  observationsOf,
  type ApplyResult,
} from "./apply-prices"
import type { FetchRun } from "./fetch-log"

export async function importPinkSheet(
  file: Buffer | ArrayBuffer | Uint8Array,
  options: {
    holdLargeMoves: boolean
    /** 시트 갱신일이 이 날짜와 같으면 이미 반영한 판이므로 적용하지 않는다. */
    unlessUpdatedOn?: string | null
  },
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const linked = await linkedResources("pink_sheet", db)
  const sheet = await parsePinkSheet(
    file,
    linked.map((r) => r.series)
  )
  if (options.unlessUpdatedOn && sheet.updatedOn === options.unlessUpdatedOn) {
    return {
      sourceUpdatedOn: sheet.updatedOn,
      result: noChanges(),
      message: `sheet updated on ${sheet.updatedOn} is already applied`,
    }
  }
  const observations = linked.flatMap((r) =>
    observationsOf(r, sheet.series.get(r.series)!)
  )
  const result = await applyPrices(
    observations,
    { source: "pink_sheet", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn: sheet.updatedOn, result }
}
