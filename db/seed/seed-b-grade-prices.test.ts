import { and, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { saveManualPrice } from "../admin/prices"
import { getPriceHistory } from "../queries/prices"
import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { seedBGradePrices } from "./seed-b-grade-prices"
import { seedElements } from "./seed-elements"

const B_GRADE = [
  "Dy",
  "Ga",
  "Li",
  "Mg",
  "Mn",
  "Nd",
  "Pr",
  "Rh",
  "Si",
  "Tb",
  "W",
]

async function resourceId(db: TestDb, symbol: string): Promise<number> {
  const [row] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, symbol))
  return row!.id
}

async function allPrices(db: TestDb) {
  return db
    .select({
      resourceId: schema.prices.resourceId,
      month: schema.prices.month,
      value: schema.prices.value,
      source: schema.prices.source,
      inputMethod: schema.prices.inputMethod,
      status: schema.prices.status,
    })
    .from(schema.prices)
    .orderBy(schema.prices.resourceId, schema.prices.month)
}

describe("seedBGradePrices", () => {
  let db: TestDb

  beforeEach(async () => {
    db = await createTestDb()
    await seedElements(db)
  })

  it("B등급 자원 11개 모두에 확정된 수동 가격이 생긴다", async () => {
    await seedBGradePrices(db)

    const rows = await db
      .selectDistinct({ symbol: schema.resources.symbol })
      .from(schema.prices)
      .innerJoin(
        schema.resources,
        eq(schema.resources.id, schema.prices.resourceId)
      )
    expect(rows.map((r) => r.symbol).sort()).toEqual(B_GRADE)

    const stored = await allPrices(db)
    for (const row of stored) {
      expect(row).toMatchObject({ inputMethod: "manual", status: "confirmed" })
    }
  })

  it("연평균을 그해 12월 값으로 넣고 출처에 연평균과 자료 이름·연도를 적는다", async () => {
    await seedBGradePrices(db)

    const lithium = await getPriceHistory("lithium", db)
    // USGS 리튬 장: 배터리급 탄산리튬 연평균, 달러/톤(MCS 2026). 2020년은 판마다 실질가격 기준이 달라 넣지 않는다.
    expect(lithium?.points).toEqual([
      { month: "2021-12-01", value: 11_700 },
      { month: "2022-12-01", value: 63_700 },
      { month: "2023-12-01", value: 39_000 },
      { month: "2024-12-01", value: 11_800 },
      { month: "2025-12-01", value: 9_000 },
    ])
    expect(lithium?.source).toContain("USGS Mineral Commodity Summaries 2026")
    expect(lithium?.source).toContain("연평균")
  })

  it("2020년 연평균은 MCS 2025에서 가져와 그 판을 출처로 적는다", async () => {
    await seedBGradePrices(db)

    const mg = await resourceId(db, "Mg")
    const [row] = await db
      .select({ value: schema.prices.value, source: schema.prices.source })
      .from(schema.prices)
      .where(
        and(
          eq(schema.prices.resourceId, mg),
          eq(schema.prices.month, "2020-12-01")
        )
      )
    // USGS MCS 2025 마그네슘 장: U.S. spot Western, 달러/파운드
    expect(row).toEqual({
      value: 2.48,
      source: "USGS Mineral Commodity Summaries 2025, 연평균",
    })
  })

  it("갈륨·프라세오디뮴은 옛 판에 같은 가격 행이 없어 2021년부터만 있다", async () => {
    await seedBGradePrices(db)

    for (const slug of ["gallium", "praseodymium"]) {
      const history = await getPriceHistory(slug, db)
      expect(history?.points[0]?.month).toBe("2021-12-01")
      expect(history?.points).toHaveLength(5)
    }
  })

  it("두 번 돌려도 결과가 같다", async () => {
    await seedBGradePrices(db)
    const first = await allPrices(db)
    await seedBGradePrices(db)
    expect(await allPrices(db)).toEqual(first)
  })

  it("관리 화면에서 넣은 수동 값은 덮어쓰지 않는다", async () => {
    const li = await resourceId(db, "Li")
    const saved = await saveManualPrice(
      {
        resourceId: li,
        month: "2024-12-01",
        value: 12_345,
        source: "직접 확인",
      },
      db
    )
    expect(saved.ok).toBe(true)

    await seedBGradePrices(db)

    const [row] = await db
      .select({ value: schema.prices.value, source: schema.prices.source })
      .from(schema.prices)
      .where(
        and(
          eq(schema.prices.resourceId, li),
          eq(schema.prices.month, "2024-12-01")
        )
      )
    expect(row).toEqual({ value: 12_345, source: "직접 확인" })
  })
  it("A등급으로 옮긴 자원에 남은 USGS 연평균 행은 지우고, 관리 화면에서 넣은 값은 둔다", async () => {
    const co = await resourceId(db, "Co")
    const usgs = (month: string, source: string) => ({
      resourceId: co,
      month,
      value: 20,
      source,
      inputMethod: "manual" as const,
      status: "confirmed" as const,
    })
    // 코발트가 B등급이던 때의 시드가 남긴 행
    await db
      .insert(schema.prices)
      .values([
        usgs("2020-12-01", "USGS Mineral Commodity Summaries 2025, 연평균"),
        usgs("2024-12-01", "USGS Mineral Commodity Summaries 2026, 연평균"),
        usgs(
          "2025-12-01",
          "USGS Mineral Commodity Summaries 2026, 연평균(추정치)"
        ),
        usgs("2023-06-01", "직접 확인"),
      ])

    await seedBGradePrices(db)

    const left = await db
      .select({ month: schema.prices.month, source: schema.prices.source })
      .from(schema.prices)
      .where(eq(schema.prices.resourceId, co))
    expect(left).toEqual([{ month: "2023-06-01", source: "직접 확인" }])
  })
})
