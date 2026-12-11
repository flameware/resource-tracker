import { and, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { saveManualPrice } from "../admin/prices"
import { getPriceHistory } from "../queries/prices"
import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import {
  leftoverAnnualPriceResources,
  seedBGradePrices,
} from "./seed-b-grade-prices"
import { seedElements } from "./seed-elements"

const B_GRADE = ["Dy", "Tb"]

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

  it("B등급 자원 2개 모두에 확정된 수동 가격이 생긴다", async () => {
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

    const terbium = await getPriceHistory("terbium", db)
    // USGS 중희토류 장: 산화테르븀 99.99% 연평균, 달러/kg(MCS 2026). 2020년은 MCS 2025 값이다.
    expect(terbium?.points).toEqual([
      { month: "2020-12-01", value: 670 },
      { month: "2021-12-01", value: 1_340 },
      { month: "2022-12-01", value: 2_050 },
      { month: "2023-12-01", value: 1_300 },
      { month: "2024-12-01", value: 812 },
      { month: "2025-12-01", value: 1_010 },
    ])
    expect(terbium?.source).toContain("USGS Mineral Commodity Summaries 2026")
    expect(terbium?.source).toContain("연평균")
  })

  it("2020년 연평균은 MCS 2025에서 가져와 그 판을 출처로 적는다", async () => {
    await seedBGradePrices(db)

    const dy = await resourceId(db, "Dy")
    const [row] = await db
      .select({ value: schema.prices.value, source: schema.prices.source })
      .from(schema.prices)
      .where(
        and(
          eq(schema.prices.resourceId, dy),
          eq(schema.prices.month, "2020-12-01")
        )
      )
    // USGS MCS 2025 희토류 장: 산화디스프로슘 99.5%, 달러/kg
    expect(row).toEqual({
      value: 261,
      source: "USGS Mineral Commodity Summaries 2025, 연평균",
    })
  })

  it("두 번 돌려도 결과가 같다", async () => {
    await seedBGradePrices(db)
    const first = await allPrices(db)
    await seedBGradePrices(db)
    expect(await allPrices(db)).toEqual(first)
  })

  it("관리 화면에서 넣은 수동 값은 덮어쓰지 않는다", async () => {
    const dy = await resourceId(db, "Dy")
    const saved = await saveManualPrice(
      {
        resourceId: dy,
        month: "2024-12-01",
        value: 3.21,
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
          eq(schema.prices.resourceId, dy),
          eq(schema.prices.month, "2024-12-01")
        )
      )
    expect(row).toEqual({ value: 3.21, source: "직접 확인" })
  })

  it.each(["Co", "Li", "Mn", "Si", "Ga", "Mg", "Rh", "W", "Nd", "Pr"])(
    "A등급으로 옮긴 %s에 남은 USGS 연평균 행은 지우고, 관리 화면에서 넣은 값은 둔다",
    async (symbol) => {
      const id = await resourceId(db, symbol)
      const usgs = (month: string, source: string) => ({
        resourceId: id,
        month,
        value: 20,
        source,
        inputMethod: "manual" as const,
        status: "confirmed" as const,
      })
      // B등급이던 때의 시드가 남긴 행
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
        .where(eq(schema.prices.resourceId, id))
      expect(left).toEqual([{ month: "2023-06-01", source: "직접 확인" }])
    }
  )

  it("자동 수집 자원에 남은 USGS 연평균 행을 찾고, 시드를 돌린 뒤에는 없다", async () => {
    const co = await resourceId(db, "Co")
    await db.insert(schema.prices).values({
      resourceId: co,
      month: "2024-12-01",
      value: 20,
      source: "USGS Mineral Commodity Summaries 2026, 연평균",
      inputMethod: "manual",
      status: "confirmed",
    })
    await saveManualPrice(
      {
        resourceId: await resourceId(db, "Dy"),
        month: "2024-12-01",
        value: 3.21,
        source: "직접 확인",
      },
      db
    )
    await seedBGradePrices(db)
    await db.insert(schema.prices).values({
      resourceId: co,
      month: "2023-12-01",
      value: 20,
      source: "USGS Mineral Commodity Summaries 2026, 연평균",
      inputMethod: "manual",
      status: "confirmed",
    })

    expect(await leftoverAnnualPriceResources(db)).toEqual(["Co"])

    await seedBGradePrices(db)

    expect(await leftoverAnnualPriceResources(db)).toEqual([])
  })
})
