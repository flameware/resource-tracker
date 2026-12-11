import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import {
  API_KEY,
  fakeFredFetch,
  json,
  observationsResponse,
  seriesResponse,
  URANIUM_OBSERVATIONS,
} from "@/lib/prices/fred.fixture"

import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { withFetchLog } from "./fetch-log"
import { SourceKeyMissingError } from "./fetch-log"
import { importFred } from "./fred"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

function uraniumFetch(observations = URANIUM_OBSERVATIONS) {
  return fakeFredFetch({
    series: () => json(seriesResponse()),
    "series/observations": () => json(observationsResponse(observations)),
  })
}

async function uraniumPrices() {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
      status: schema.prices.status,
      source: schema.prices.source,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(eq(schema.resources.symbol, "U"))
    .orderBy(schema.prices.month)
}

describe("importFred", () => {
  it("FRED에 연결된 우라늄의 월 가격을 넣고 시리즈 갱신일을 돌려준다", async () => {
    const { fetch } = uraniumFetch()

    const run = await importFred(
      { apiKey: API_KEY, holdLargeMoves: false, fetch },
      db
    )

    expect(run).toMatchObject({
      sourceUpdatedOn: "2026-12-01",
      result: { inserted: 6, revised: 0, held: 1 },
    })
    expect(await uraniumPrices()).toEqual([
      { month: "1992-01-01", value: 9.1, status: "confirmed", source: "fred" },
      { month: "1992-02-01", value: null, status: "held", source: "fred" },
      { month: "1992-03-01", value: 8.75, status: "confirmed", source: "fred" },
      {
        month: "2026-08-01",
        value: 71.09474744380952,
        status: "confirmed",
        source: "fred",
      },
      {
        month: "2026-09-01",
        value: 72.47442565545455,
        status: "confirmed",
        source: "fred",
      },
      {
        month: "2026-10-01",
        value: 72.887620785,
        status: "confirmed",
        source: "fred",
      },
    ])
    expect(await db.$count(schema.prices)).toBe(6)
  })

  it("같은 응답을 다시 적용하면 바뀌는 것이 없다", async () => {
    await importFred(
      { apiKey: API_KEY, holdLargeMoves: false, fetch: uraniumFetch().fetch },
      db
    )

    const again = await importFred(
      { apiKey: API_KEY, holdLargeMoves: true, fetch: uraniumFetch().fetch },
      db
    )

    expect(again.result).toMatchObject({ inserted: 0, revised: 0, held: 0 })
  })

  it("키가 없으면 FRED를 부르지 않고 이유를 수집 로그에 남긴다", async () => {
    const { fetch, calls } = uraniumFetch()

    await expect(
      withFetchLog(
        "fred",
        () =>
          importFred({ apiKey: undefined, holdLargeMoves: false, fetch }, db),
        db
      )
    ).rejects.toThrow(SourceKeyMissingError)

    expect(calls).toEqual([])
    expect(await db.$count(schema.prices)).toBe(0)
    expect(
      await db
        .select({
          source: schema.fetchLogs.source,
          outcome: schema.fetchLogs.outcome,
          message: schema.fetchLogs.message,
        })
        .from(schema.fetchLogs)
    ).toEqual([
      {
        source: "fred",
        outcome: "failed",
        message: "FRED_API_KEY is not set; FRED skipped",
      },
    ])
  })
})
