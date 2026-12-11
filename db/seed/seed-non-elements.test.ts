import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { seedElements } from "./seed-elements"
import { seedNonElements } from "./seed-non-elements"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
})

async function nonElements() {
  return db
    .select()
    .from(schema.resources)
    .where(eq(schema.resources.kind, "non_element"))
    .orderBy(asc(schema.resources.slug))
}

async function primaryCategoryOf(slug: string) {
  const [row] = await db
    .select({ category: schema.categories.slug })
    .from(schema.resourceCategories)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.resourceCategories.resourceId)
    )
    .innerJoin(
      schema.categories,
      eq(schema.categories.id, schema.resourceCategories.categoryId)
    )
    .where(eq(schema.resources.slug, slug))
  return row?.category
}

describe("seedNonElements", () => {
  it("비원소 자원 15개를 A등급, Pink Sheet 열에 연결해 넣는다", async () => {
    await seedNonElements(db)

    const rows = await nonElements()
    expect(
      Object.fromEntries(
        rows.map((r) => [r.slug, [r.grade, r.priceSource, r.priceSeries]])
      )
    ).toEqual({
      "crude-oil": ["A", "pink_sheet", "Crude oil, Brent"],
      "natural-gas": ["A", "pink_sheet", "Natural gas, US"],
      coal: ["A", "pink_sheet", "Coal, Australian"],
      wheat: ["A", "pink_sheet", "Wheat, US HRW"],
      corn: ["A", "pink_sheet", "Maize"],
      soybeans: ["A", "pink_sheet", "Soybeans"],
      rice: ["A", "pink_sheet", "Rice, Thai 5%"],
      sugar: ["A", "pink_sheet", "Sugar, world"],
      coffee: ["A", "pink_sheet", "Coffee, Arabica"],
      cocoa: ["A", "pink_sheet", "Cocoa"],
      cotton: ["A", "pink_sheet", "Cotton, A Index"],
      rubber: ["A", "pink_sheet", "Rubber, TSR20 **"],
      timber: ["A", "pink_sheet", "Sawnwood, Malaysian"],
      urea: ["A", "pink_sheet", "Urea"],
      dap: ["A", "pink_sheet", "DAP"],
    })
    for (const r of rows) {
      expect(r).toMatchObject({
        symbol: null,
        atomicNumber: null,
        proxyLabel: null,
      })
      expect(r.benchmarkLabel).toBeTruthy()
      expect(r.tradeUnit).toBeTruthy()
    }
  })

  it("거래 단위는 Pink Sheet 단위를 쓰고, 천연가스와 목재만 kg당 가격이 없다", async () => {
    await seedNonElements(db)

    const units = Object.fromEntries(
      (await nonElements()).map((r) => [r.slug, [r.tradeUnit, r.kgPerUnit]])
    )
    expect(units).toMatchObject({
      "crude-oil": ["bbl", expect.any(Number)],
      "natural-gas": ["mmbtu", null],
      coal: ["mt", 1000],
      wheat: ["mt", 1000],
      sugar: ["kg", 1],
      coffee: ["kg", 1],
      timber: ["m3", null],
      urea: ["mt", 1000],
      dap: ["mt", 1000],
    })
    const barrelKg = units["crude-oil"]![1] as number
    expect(barrelKg).toBeGreaterThan(120)
    expect(barrelKg).toBeLessThan(145)
  })

  it("자원마다 비원소 카테고리 하나를 주 카테고리로 갖는다", async () => {
    await seedNonElements(db)

    expect(await primaryCategoryOf("crude-oil")).toBe("energy")
    expect(await primaryCategoryOf("wheat")).toBe("grain")
    expect(await primaryCategoryOf("cocoa")).toBe("soft")
    expect(await primaryCategoryOf("timber")).toBe("wood")
    expect(await primaryCategoryOf("dap")).toBe("fertilizer-product")
    expect(await db.$count(schema.resourceCategories)).toBe(15)
  })

  it("두 번 돌려도, 원소 시드와 어떤 순서로 돌려도 결과가 같다", async () => {
    const first = await seedNonElements(db)
    await seedElements(db)
    const second = await seedNonElements(db)

    expect(second).toEqual(first)
    expect(first).toEqual({ resources: 15, categories: 5, links: 15 })
    expect(await db.$count(schema.resources)).toBe(118 + 15)
    expect(await db.$count(schema.categories)).toBe(15 + 5)
  })

  it("다시 돌려도 관리자가 쓴 공부 콘텐츠는 지우지 않는다", async () => {
    await seedNonElements(db)
    await db
      .update(schema.resources)
      .set({ summary: "브렌트유는 북해산 원유다", reviewStatus: "reviewed" })
      .where(eq(schema.resources.slug, "crude-oil"))

    await seedNonElements(db)

    const [oil] = await db
      .select()
      .from(schema.resources)
      .where(eq(schema.resources.slug, "crude-oil"))
    expect(oil).toMatchObject({
      summary: "브렌트유는 북해산 원유다",
      reviewStatus: "reviewed",
    })
  })
})
