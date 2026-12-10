import { eq } from "drizzle-orm"

import { parsePinkSheet } from "@/lib/prices/pink-sheet"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import { applyPrices, type PriceObservation } from "./apply-prices"
import type { FetchRun } from "./fetch-log"

/** 내려받은 Pink Sheet xlsx를 `price_source = 'pink_sheet'`인 자원들에 적용한다. */
export async function importPinkSheet(
  file: Buffer | ArrayBuffer | Uint8Array,
  options: { holdLargeMoves: boolean },
  db: Db = getDb()
): Promise<FetchRun> {
  const linked = await db
    .select({
      id: schema.resources.id,
      series: schema.resources.priceSeries,
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "pink_sheet"))

  const sheet = await parsePinkSheet(
    file,
    linked.map((r) => r.series!)
  )
  const observations: PriceObservation[] = linked.flatMap((r) =>
    sheet.series.get(r.series!)!.map((p) => ({ resourceId: r.id, ...p }))
  )
  const result = await applyPrices(
    observations,
    { source: "pink_sheet", holdLargeMoves: options.holdLargeMoves },
    db
  )
  return { sourceUpdatedOn: sheet.updatedOn, result }
}
