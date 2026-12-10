import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import {
  monthlyPrices,
  pinkSheetWorkbook,
} from "@/lib/prices/pink-sheet.fixture"

import * as schema from "../schema"
import { ELEMENT_PRICING } from "../seed/catalog"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { importPinkSheet } from "./pink-sheet"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

const SERIES = Object.values(ELEMENT_PRICING)
  .filter((p) => p.priceSource === "pink_sheet")
  .map((p) => p.priceSeries!)

async function fullSheet(rows: { month: string; base: number | string }[]) {
  return pinkSheetWorkbook(
    monthlyPrices({
      headers: ["Urea ", ...SERIES],
      rows: rows.map(({ month, base }) => [
        month,
        1,
        ...SERIES.map((_, i) => (typeof base === "number" ? base + i : base)),
      ]),
    })
  )
}

async function pricesOf(symbol: string) {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
      status: schema.prices.status,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(eq(schema.resources.symbol, symbol))
    .orderBy(schema.prices.month)
}

describe("importPinkSheet", () => {
  it("Pink Sheet에 연결된 자원 12개의 월 가격을 넣고 시트 갱신일을 돌려준다", async () => {
    const file = await fullSheet([
      { month: "2026M10", base: 100 },
      { month: "2026M11", base: 10 },
    ])

    const run = await importPinkSheet(file, { holdLargeMoves: false }, db)

    expect(run).toMatchObject({
      sourceUpdatedOn: "2026-12-02",
      result: { inserted: 24, revised: 0, held: 0 },
    })
    expect(await db.$count(schema.prices)).toBe(24)
    expect(await pricesOf("Cu")).toEqual([
      {
        month: "2026-10-01",
        value: 100 + SERIES.indexOf("Copper"),
        status: "confirmed",
      },
      {
        month: "2026-11-01",
        value: 10 + SERIES.indexOf("Copper"),
        status: "confirmed",
      },
    ])
    expect(await pricesOf("U")).toEqual([])
  })

  it("일일 수집처럼 규칙을 켜면 급변한 달을 보류한다", async () => {
    const file = await fullSheet([
      { month: "2026M10", base: 100 },
      { month: "2026M11", base: 10 },
    ])

    const run = await importPinkSheet(file, { holdLargeMoves: true }, db)

    expect(run.result).toMatchObject({ inserted: 24, revised: 0, held: 12 })
  })

  it("자원에 연결된 열이 시트에 없으면 실패한다", async () => {
    const file = await pinkSheetWorkbook(
      monthlyPrices({ headers: ["Copper"], rows: [["2026M11", 1]] })
    )

    await expect(
      importPinkSheet(file, { holdLargeMoves: false }, db)
    ).rejects.toThrow(/not found/)
    expect(await db.$count(schema.prices)).toBe(0)
  })
})
