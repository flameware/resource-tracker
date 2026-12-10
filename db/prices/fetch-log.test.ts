import { beforeEach, describe, expect, it } from "vitest"

import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { withFetchLog } from "./fetch-log"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
})

async function logs() {
  return db
    .select({
      source: schema.fetchLogs.source,
      outcome: schema.fetchLogs.outcome,
      sourceUpdatedOn: schema.fetchLogs.sourceUpdatedOn,
      inserted: schema.fetchLogs.inserted,
      revised: schema.fetchLogs.revised,
      held: schema.fetchLogs.held,
      message: schema.fetchLogs.message,
    })
    .from(schema.fetchLogs)
}

describe("withFetchLog", () => {
  it("바뀐 값이 있으면 updated와 건수, 출처 갱신일을 남긴다", async () => {
    const run = await withFetchLog(
      "pink_sheet",
      async () => ({
        sourceUpdatedOn: "2026-12-02",
        result: { inserted: 12, revised: 1, held: 2 },
      }),
      db
    )

    expect(run.outcome).toBe("updated")
    expect(await logs()).toEqual([
      {
        source: "pink_sheet",
        outcome: "updated",
        sourceUpdatedOn: "2026-12-02",
        inserted: 12,
        revised: 1,
        held: 2,
        message: null,
      },
    ])
  })

  it("바뀐 값이 없으면 unchanged를 남긴다", async () => {
    await withFetchLog(
      "fred",
      async () => ({
        sourceUpdatedOn: null,
        result: { inserted: 0, revised: 0, held: 0 },
        message: "not modified",
      }),
      db
    )

    expect(await logs()).toMatchObject([
      { source: "fred", outcome: "unchanged", message: "not modified" },
    ])
  })

  it("실패하면 이유를 failed로 남기고 에러를 다시 던진다", async () => {
    await expect(
      withFetchLog(
        "pink_sheet",
        async () => {
          throw new Error('column "Gold" not found')
        },
        db
      )
    ).rejects.toThrow(/Gold/)

    expect(await logs()).toMatchObject([
      {
        outcome: "failed",
        inserted: 0,
        message: 'column "Gold" not found',
      },
    ])
  })
})
