import { beforeEach, describe, expect, it, vi } from "vitest"

import { createStock } from "@/db/admin/stocks"
import { createTestDb, type TestDb } from "@/db/test-db"

const state = vi.hoisted(() => ({ db: undefined as unknown }))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => state.db,
}))

const page = await import("./page")

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  state.db = db
})

const render = (market: string, ticker: string) =>
  page.default({ params: Promise.resolve({ market, ticker }) })

describe("종목 상세 페이지", () => {
  it("빌드 뒤 관리에서 더한 종목도 요청 때 연다", async () => {
    expect(await page.generateStaticParams()).toEqual([])
    await createStock(
      { market: "US", ticker: "ALB", name: "Albemarle", productType: "stock" },
      db
    )

    expect(page.dynamicParams).toBe(true)
    await expect(render("us", "ALB")).resolves.toBeTruthy()
  })

  it("없는 종목은 404", async () => {
    await expect(render("us", "NOPE")).rejects.toMatchObject({
      digest: expect.stringContaining("404"),
    })
  })
})
