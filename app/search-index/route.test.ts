import { beforeEach, describe, expect, it, vi } from "vitest"

import { createStock } from "@/db/admin/stocks"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"
import type { SearchCatalog } from "@/lib/search"

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => state.db,
}))

const route = await import("./route")

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  state.db = db
})

describe("GET /search-index", () => {
  it("정적으로 만들고, 자원과 종목 목록을 JSON으로 준다", async () => {
    await createStock(
      { market: "US", ticker: "FCX", name: "Freeport", productType: "stock" },
      db
    )

    const response = await route.GET()
    const catalog = (await response.json()) as SearchCatalog

    expect(route.dynamic).toBe("force-static")
    expect(catalog.resources).toContainEqual({
      slug: "copper",
      nameKo: "구리",
      nameEn: "Copper",
      symbol: "Cu",
    })
    expect(catalog.stocks).toEqual([
      { market: "US", ticker: "FCX", name: "Freeport", productType: "stock" },
    ])
  })
})
