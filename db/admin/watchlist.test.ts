import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { applyPrices } from "../prices/apply-prices"
import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { getResourceAdminState } from "./resource-state"
import { listWatchlist, setWatched } from "./watchlist"

let db: TestDb

async function resourceId(slug: string): Promise<number> {
  const [row] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.slug, slug))
  return row!.id
}

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

describe("setWatched", () => {
  it("표시하면 관심 자원이 되고, 해제하면 빠진다", async () => {
    expect(await setWatched("copper", true, db)).toEqual({
      ok: true,
      revalidate: ["/admin/watchlist"],
    })
    expect(await getResourceAdminState("copper", db)).toMatchObject({
      watched: true,
    })

    expect(await setWatched("copper", false, db)).toMatchObject({ ok: true })
    expect(await getResourceAdminState("copper", db)).toMatchObject({
      watched: false,
    })
  })

  it("이미 관심 자원이어도 다시 표시할 수 있다", async () => {
    await setWatched("copper", true, db)
    expect(await setWatched("copper", true, db)).toMatchObject({ ok: true })
    expect(await listWatchlist(db)).toHaveLength(1)
  })

  it("없는 자원은 거부한다", async () => {
    expect(await setWatched("unobtainium", true, db)).toEqual({
      ok: false,
      error: "자원을 찾을 수 없습니다.",
    })
  })
})

describe("getResourceAdminState", () => {
  it("없는 자원이면 null", async () => {
    expect(await getResourceAdminState("unobtainium", db)).toBeNull()
  })
})

describe("listWatchlist", () => {
  it("최근에 표시한 자원부터, 최근 변동률과 함께 돌려준다", async () => {
    const copper = await resourceId("copper")
    await applyPrices(
      [
        { resourceId: copper, month: "2025-11-01", value: 10000 },
        { resourceId: copper, month: "2026-10-01", value: 12000 },
        { resourceId: copper, month: "2026-11-01", value: 13200 },
      ],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )
    await setWatched("copper", true, db)
    // 같은 밀리초에 들어갈 수 있어 먼저 표시한 시각을 하루 앞당긴다.
    await db
      .update(schema.watchlist)
      .set({ createdAt: new Date("2026-12-01T00:00:00Z") })
    await setWatched("lithium", true, db)

    const list = await listWatchlist(db)

    expect(list.map((r) => r.slug)).toEqual(["lithium", "copper"])
    expect(list[0]).toMatchObject({
      nameKo: "리튬",
      symbol: "Li",
      change: null,
    })
    expect(list[1]!.change).toEqual({
      latest: { month: "2026-11-01", value: 13200 },
      rates: {
        "1m": expect.closeTo(0.1),
        "1y": expect.closeTo(0.32),
        "5y": null,
      },
    })
  })

  it("관심 자원이 없으면 빈 목록", async () => {
    expect(await listWatchlist(db)).toEqual([])
  })
})
