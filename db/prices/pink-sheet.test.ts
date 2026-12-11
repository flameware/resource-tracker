import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import {
  monthlyPrices,
  pinkSheetWorkbook,
} from "@/lib/prices/pink-sheet.fixture"

import * as schema from "../schema"
import { ELEMENT_PRICING } from "../seed/catalog"
import { NON_ELEMENTS } from "../seed/non-elements"
import { seedElements } from "../seed/seed-elements"
import { seedNonElements } from "../seed/seed-non-elements"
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

describe("importPinkSheet — 비원소 자원", () => {
  it("비원소 자원도 연결된 열에서 월 가격을 받는다", async () => {
    await seedNonElements(db)
    const named = ["Crude oil, Brent", "Natural gas, US", "Rubber, TSR20 **"]
    const rest = NON_ELEMENTS.map((r) => r.priceSeries).filter(
      (s) => !named.includes(s)
    )
    const ones = (names: string[]) => names.map(() => 1)
    const file = await pinkSheetWorkbook(
      monthlyPrices({
        headers: [...SERIES, ...named, ...rest],
        rows: [
          ["2026M10", ...ones(SERIES), 74.2, 3.1, 1.75, ...ones(rest)],
          ["2026M11", ...ones(SERIES), 95.3, 2.94, "…", ...ones(rest)],
        ],
      })
    )

    const run = await importPinkSheet(file, { holdLargeMoves: false }, db)

    expect(run.result).toMatchObject({ inserted: (12 + 15) * 2, held: 1 })
    expect(await pricesOfSlug("crude-oil")).toEqual([
      { month: "2026-10-01", value: 74.2, status: "confirmed" },
      { month: "2026-11-01", value: 95.3, status: "confirmed" },
    ])
    expect(await pricesOfSlug("natural-gas")).toEqual([
      { month: "2026-10-01", value: 3.1, status: "confirmed" },
      { month: "2026-11-01", value: 2.94, status: "confirmed" },
    ])
    // 실제 파일처럼 값 대신 "…"가 있는 달은 보류로 남는다.
    expect(await pricesOfSlug("rubber")).toEqual([
      { month: "2026-10-01", value: 1.75, status: "confirmed" },
      { month: "2026-11-01", value: null, status: "held" },
    ])
  })
})

async function pricesOfSlug(slug: string) {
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
    .where(eq(schema.resources.slug, slug))
    .orderBy(schema.prices.month)
}
