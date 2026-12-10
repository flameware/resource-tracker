import { eq } from "drizzle-orm"
import { beforeAll, describe, expect, it } from "vitest"

import { applyPrices } from "../prices/apply-prices"
import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { getPriceHistory, listChangeSummaries } from "./prices"

let db: TestDb

async function resourceId(symbol: string): Promise<number> {
  const [row] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, symbol))
  return row!.id
}

beforeAll(async () => {
  db = await createTestDb()
  await seedElements(db)
  const copper = await resourceId("Cu")
  const gold = await resourceId("Au")
  await applyPrices(
    [
      { resourceId: copper, month: "2021-11-01", value: 9765 },
      { resourceId: copper, month: "2025-11-01", value: 10810 },
      { resourceId: copper, month: "2026-09-01", value: 14474 },
      { resourceId: copper, month: "2026-10-01", value: 14508 },
      { resourceId: copper, month: "2026-11-01", value: 13109 },
      { resourceId: gold, month: "2026-10-01", value: 4105 },
      { resourceId: gold, month: "2026-11-01", value: null },
    ],
    { source: "pink_sheet", holdLargeMoves: false },
    db
  )
})

describe("getPriceHistory", () => {
  it("확정 월 가격을 오래된 순으로, 최신 가격의 출처와 변동률과 함께 낸다", async () => {
    const history = await getPriceHistory("copper", db)

    expect(history?.source).toBe("pink_sheet")
    expect(history?.points.map((p) => p.month)).toEqual([
      "2021-11-01",
      "2025-11-01",
      "2026-09-01",
      "2026-10-01",
      "2026-11-01",
    ])
    expect(history?.summary.latest).toEqual({
      month: "2026-11-01",
      value: 13109,
    })
    expect(history?.summary.rates["5y"]).toBeCloseTo(0.34245, 4)
  })

  it("보류 가격은 차트에도 최신 가격에도 쓰지 않는다", async () => {
    const history = await getPriceHistory("gold", db)

    expect(history?.points).toEqual([{ month: "2026-10-01", value: 4105 }])
    expect(history?.summary.latest?.month).toBe("2026-10-01")
  })

  it("확정 가격이 없는 자원은 null이다", async () => {
    expect(await getPriceHistory("lithium", db)).toBeNull()
  })
})

describe("listChangeSummaries", () => {
  it("확정 가격이 있는 모든 자원의 변동률을 slug별로 한 번에 낸다", async () => {
    const all = await listChangeSummaries(db)

    expect([...all.keys()].sort()).toEqual(["copper", "gold"])
    expect(all.get("copper")).toEqual(
      (await getPriceHistory("copper", db))!.summary
    )
    expect(all.get("gold")).toEqual({
      latest: { month: "2026-10-01", value: 4105 },
      rates: { "1m": null, "1y": null, "5y": null },
    })
  })
})
