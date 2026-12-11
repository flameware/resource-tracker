import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import {
  externalSheet,
  IMF_COLUMNS,
  imfWorkbook,
} from "@/lib/prices/imf.fixture"

import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { importImf } from "./imf"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

const { cobalt, palladium, molybdenum, lithium } = IMF_COLUMNS

function file() {
  return imfWorkbook(
    externalSheet(
      [molybdenum, cobalt, lithium, palladium],
      [
        ["2010M4", null, 41_000, null, 480],
        ["2010M5", 36_637.5, 42_000, null, 490],
        ["2026M8", 71_466.5, 55_853.75, 148_620, 1_348.25],
      ]
    )
  )
}

async function pricesOf(symbol: string) {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
      source: schema.prices.source,
      status: schema.prices.status,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(eq(schema.resources.symbol, symbol))
    .orderBy(asc(schema.prices.month))
}

describe("importImf", () => {
  it("IMF에 연결된 코발트·팔라듐·몰리브덴의 월 가격을 출처 imf로 넣는다", async () => {
    const run = await importImf(
      await file(),
      { updatedOn: "2026-10-02", holdLargeMoves: false },
      db
    )

    expect(run).toMatchObject({
      sourceUpdatedOn: "2026-10-02",
      result: { inserted: 3 + 3 + 2, revised: 0, held: 0 },
    })
    expect(await pricesOf("Co")).toEqual([
      {
        month: "2010-04-01",
        value: 41_000,
        source: "imf",
        status: "confirmed",
      },
      {
        month: "2010-05-01",
        value: 42_000,
        source: "imf",
        status: "confirmed",
      },
      {
        month: "2026-08-01",
        value: 55_853.75,
        source: "imf",
        status: "confirmed",
      },
    ])
    expect((await pricesOf("Pd")).map((p) => p.value)).toEqual([
      480, 490, 1_348.25,
    ])
  })

  it("몰리브덴은 톤당 값을 1,000으로 나눠 kg당 값으로 넣고, 시작 전 빈 달은 넣지 않는다", async () => {
    await importImf(
      await file(),
      { updatedOn: "2026-10-02", holdLargeMoves: false },
      db
    )

    expect(
      (await pricesOf("Mo")).map(({ month, value }) => [month, value])
    ).toEqual([
      ["2010-05-01", 36.6375],
      ["2026-08-01", 71.4665],
    ])
  })

  it("파일 날짜가 마지막으로 반영한 날짜와 같으면 적용하지 않는다", async () => {
    const run = await importImf(
      await file(),
      {
        updatedOn: "2026-10-02",
        unlessUpdatedOn: "2026-10-02",
        holdLargeMoves: true,
      },
      db
    )

    expect(run.result).toMatchObject({ inserted: 0, revised: 0 })
    expect(run.message).toMatch(/already applied/)
    expect(await db.$count(schema.prices)).toBe(0)
  })
})
