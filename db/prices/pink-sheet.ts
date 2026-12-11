import { eq } from "drizzle-orm"

import { parsePinkSheet } from "@/lib/prices/pink-sheet"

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

export async function importPinkSheet(
  file: Buffer | ArrayBuffer | Uint8Array,
  options: {
    holdLargeMoves: boolean
    /** 시트 갱신일이 이 날짜와 같으면 이미 반영한 판이므로 적용하지 않는다. */
    unlessUpdatedOn?: string | null
  },
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const linked = await db
    .select({
      id: schema.resources.id,
      series: schema.resources.priceSeries,
      divisor: schema.resources.priceDivisor,
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "pink_sheet"))

  const sheet = await parsePinkSheet(
    file,
    linked.map((r) => r.series!)
  )
  if (options.unlessUpdatedOn && sheet.updatedOn === options.unlessUpdatedOn) {
    return {
      sourceUpdatedOn: sheet.updatedOn,
      result: noChanges(),
      message: `sheet updated on ${sheet.updatedOn} is already applied`,
    }
  }
  const observations: PriceObservation[] = linked.flatMap((r) =>
    sheet.series.get(r.series!)!.map(({ month, value }) => ({
      resourceId: r.id,
      month,
      value: inTradeUnit(value, r.divisor),
    }))
  )
  const result = await applyPrices(
    observations,
    { source: "pink_sheet", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn: sheet.updatedOn, result }
}
