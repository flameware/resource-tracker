import { beforeEach, describe, expect, it } from "vitest"

import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { lastSuccessBySource, listFetchLogs } from "./fetch-logs"

let db: TestDb

function log(
  ranAt: string,
  source: schema.PriceSource,
  outcome: schema.FetchOutcome,
  extra: Partial<typeof schema.fetchLogs.$inferInsert> = {}
) {
  return { ranAt: new Date(ranAt), source, outcome, ...extra }
}

beforeEach(async () => {
  db = await createTestDb()
  await db.insert(schema.fetchLogs).values([
    log("2026-12-08T21:00:00Z", "pink_sheet", "updated", {
      sourceUpdatedOn: "2026-12-02",
      inserted: 24,
      held: 1,
      message: "file",
    }),
    log("2026-12-08T21:00:05Z", "fred", "unchanged", {
      sourceUpdatedOn: "2026-12-01",
    }),
    log("2026-12-09T21:00:00Z", "pink_sheet", "failed", {
      message: "503",
    }),
    log("2026-12-09T21:00:05Z", "fred", "failed", { message: "no key" }),
  ])
})

describe("listFetchLogs", () => {
  it("최근 실행부터 돌려준다", async () => {
    const logs = await listFetchLogs({ limit: 3 }, db)

    expect(logs.map((l) => [l.source, l.outcome])).toEqual([
      ["fred", "failed"],
      ["pink_sheet", "failed"],
      ["fred", "unchanged"],
    ])
    expect(logs[2]).toMatchObject({
      ranAt: new Date("2026-12-08T21:00:05Z"),
      sourceUpdatedOn: "2026-12-01",
      inserted: 0,
      revised: 0,
      held: 0,
      message: null,
    })
  })
})

describe("lastSuccessBySource", () => {
  it("출처마다 실패를 뺀 마지막 실행 시각을 돌려준다", async () => {
    expect(await lastSuccessBySource(db)).toEqual([
      { source: "pink_sheet", ranAt: new Date("2026-12-08T21:00:00Z") },
      { source: "fred", ranAt: new Date("2026-12-08T21:00:05Z") },
      { source: "imf", ranAt: null },
      { source: "customs_kr", ranAt: null },
    ])
  })

  it("성공한 적 없는 출처는 시각이 비어 있다", async () => {
    const empty = await createTestDb()
    expect(await lastSuccessBySource(empty)).toEqual([
      { source: "pink_sheet", ranAt: null },
      { source: "fred", ranAt: null },
      { source: "imf", ranAt: null },
      { source: "customs_kr", ranAt: null },
    ])
  })
})
