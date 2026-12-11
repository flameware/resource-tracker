// 스키마 → generate가 만든 SQL이 실제 Postgres(PGlite)에 올라가고, 도메인 규칙을 제약이 지키는지 본다.
// 규칙의 근거는 GLOSSARY.md다.
import { sql } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import * as schema from "./schema"
import { createTestDb, violatedConstraint, type TestDb } from "./test-db"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
})

const copper = {
  slug: "copper",
  kind: "element" as const,
  nameKo: "구리",
  nameEn: "Copper",
  symbol: "Cu",
  atomicNumber: 29,
  gridRow: 4,
  gridCol: 11,
}

const crudeOil = {
  slug: "crude-oil",
  kind: "non_element" as const,
  nameKo: "원유",
  nameEn: "Crude oil",
}

async function insertResource(values: typeof schema.resources.$inferInsert) {
  const [row] = await db
    .insert(schema.resources)
    .values(values)
    .returning({ id: schema.resources.id })
  if (!row) throw new Error("resource insert returned no row")
  return row.id
}

async function insertStock(ticker = "005490") {
  const [row] = await db
    .insert(schema.stocks)
    .values({ market: "KR", ticker, name: "POSCO홀딩스", productType: "stock" })
    .returning({ id: schema.stocks.id })
  if (!row) throw new Error("stock insert returned no row")
  return row.id
}

describe("마이그레이션", () => {
  it("빈 Postgres에 앱 테이블을 모두 만든다", async () => {
    const rows = await db.execute<{ table_name: string }>(sql`
      select table_name from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE'
      order by table_name
    `)
    expect(rows.rows.map((r) => r.table_name)).toEqual([
      "account",
      "categories",
      "exposures",
      "fetch_logs",
      "industries",
      "prices",
      "productions",
      "resource_categories",
      "resource_notes",
      "resources",
      "session",
      "stocks",
      "usages",
      "user",
      "verification",
      "watchlist",
    ])
  })
})

describe("자원", () => {
  it("원소 자원은 원자번호·칸·기호를 갖고, 비원소 자원은 원자번호와 칸이 없다", async () => {
    await insertResource(copper)
    await insertResource(crudeOil)

    expect(
      await violatedConstraint(
        insertResource({
          ...copper,
          slug: "x",
          atomicNumber: 30,
          gridCol: null,
        })
      )
    ).toBe("resources_element_shape")
    expect(
      await violatedConstraint(
        insertResource({ ...crudeOil, slug: "y", atomicNumber: 100 })
      )
    ).toBe("resources_element_shape")
  })

  it("주기율표의 한 칸에는 원소 하나만 놓인다", async () => {
    await insertResource(copper)
    expect(
      await violatedConstraint(
        insertResource({
          ...copper,
          slug: "zinc",
          symbol: "Zn",
          atomicNumber: 30,
        })
      )
    ).toBe("resources_grid_cell")
  })

  it("등급의 기본값은 C, 검수 상태의 기본값은 초안이다", async () => {
    await insertResource(copper)
    const [row] = await db.select().from(schema.resources)
    expect(row?.grade).toBe("C")
    expect(row?.reviewStatus).toBe("draft")
  })

  it("대리 가격을 쓰는 자원은 kg당 환산 계수를 갖지 않는다", async () => {
    expect(
      await violatedConstraint(
        insertResource({
          ...copper,
          slug: "iron",
          symbol: "Fe",
          atomicNumber: 26,
          gridCol: 8,
          proxyLabel: "철광석 62% Fe",
          kgPerUnit: 1000,
        })
      )
    ).toBe("resources_no_kg_for_proxy")
  })

  it("자동 수집 출처가 있으면 시리즈 이름도 있어야 한다", async () => {
    expect(
      await violatedConstraint(
        insertResource({ ...copper, priceSource: "pink_sheet" })
      )
    ).toBe("resources_series_with_source")
  })

  it("카테고리는 여러 개를 가질 수 있지만 주 카테고리는 하나뿐이다", async () => {
    const resourceId = await insertResource(copper)
    const cats = await db
      .insert(schema.categories)
      .values([
        { slug: "industrial", nameKo: "산업금속" },
        { slug: "battery", nameKo: "배터리 금속" },
      ])
      .returning({ id: schema.categories.id })

    await db
      .insert(schema.resourceCategories)
      .values({ resourceId, categoryId: cats[0]!.id, isPrimary: true })
    await db
      .insert(schema.resourceCategories)
      .values({ resourceId, categoryId: cats[1]!.id, isPrimary: false })

    await db.delete(schema.resourceCategories)
    await db
      .insert(schema.resourceCategories)
      .values({ resourceId, categoryId: cats[0]!.id, isPrimary: true })
    expect(
      await violatedConstraint(
        db
          .insert(schema.resourceCategories)
          .values({ resourceId, categoryId: cats[1]!.id, isPrimary: true })
      )
    ).toBe("resource_categories_one_primary")
  })
})

describe("월 가격", () => {
  it("자원과 연월 조합마다 하나뿐이다", async () => {
    const resourceId = await insertResource(copper)
    const row = {
      resourceId,
      month: "2026-11-01",
      value: 9800,
      source: "pink_sheet",
      inputMethod: "auto" as const,
      status: "confirmed" as const,
    }
    await db.insert(schema.prices).values(row)
    expect(await violatedConstraint(db.insert(schema.prices).values(row))).toBe(
      "prices_pkey"
    )
  })

  it("연월은 그 달 1일로 적는다", async () => {
    const resourceId = await insertResource(copper)
    expect(
      await violatedConstraint(
        db.insert(schema.prices).values({
          resourceId,
          month: "2026-11-15",
          value: 9800,
          source: "pink_sheet",
          inputMethod: "auto",
          status: "confirmed",
        })
      )
    ).toBe("prices_month_first_day")
  })

  it("값이 비어 있으면 보류여야 한다", async () => {
    const resourceId = await insertResource(copper)
    const empty = {
      resourceId,
      month: "2026-11-01",
      value: null,
      source: "pink_sheet",
      inputMethod: "auto" as const,
    }
    expect(
      await violatedConstraint(
        db.insert(schema.prices).values({ ...empty, status: "confirmed" })
      )
    ).toBe("prices_empty_is_held")
    await db.insert(schema.prices).values({ ...empty, status: "held" })
  })
})

describe("노출", () => {
  it("한 종목이 같은 자원의 생산자이면서 소비자일 수 있지만, 같은 관계는 하나뿐이다", async () => {
    const resourceId = await insertResource(copper)
    const stockId = await insertStock()
    const base = { resourceId, stockId, intensity: "medium" as const }

    await db.insert(schema.exposures).values({
      ...base,
      relation: "producer",
      rationale: "광산 지분을 보유한다",
    })
    await db.insert(schema.exposures).values({
      ...base,
      relation: "consumer",
      rationale: "2차전지 소재 원료로 쓴다",
    })
    expect(
      await violatedConstraint(
        db.insert(schema.exposures).values({
          ...base,
          relation: "producer",
          rationale: "중복",
        })
      )
    ).toBe("exposures_pkey")
  })

  it("근거 메모는 반드시 있고 공백만으로는 안 된다", async () => {
    const resourceId = await insertResource(copper)
    const stockId = await insertStock()
    expect(
      await violatedConstraint(
        db.insert(schema.exposures).values({
          resourceId,
          stockId,
          relation: "producer",
          intensity: "high",
          rationale: "   ",
        })
      )
    ).toBe("exposures_rationale_present")
  })

  it("종목은 시장과 티커 조합마다 하나다", async () => {
    await insertStock("005490")
    expect(await violatedConstraint(insertStock("005490"))).toBe(
      "stocks_market_ticker"
    )
  })
})

describe("삭제", () => {
  it("자원을 지우면 가격·노출·메모·관심 표시가 함께 지워진다", async () => {
    const resourceId = await insertResource(copper)
    const stockId = await insertStock()
    await db.insert(schema.prices).values({
      resourceId,
      month: "2026-11-01",
      value: 9800,
      source: "pink_sheet",
      inputMethod: "auto",
      status: "confirmed",
    })
    await db.insert(schema.exposures).values({
      resourceId,
      stockId,
      relation: "producer",
      intensity: "high",
      rationale: "광산",
    })
    await db.insert(schema.resourceNotes).values({ resourceId, body: "메모" })
    await db.insert(schema.watchlist).values({ resourceId })

    await db.delete(schema.resources)

    for (const table of [
      schema.prices,
      schema.exposures,
      schema.resourceNotes,
      schema.watchlist,
    ]) {
      expect(await db.select().from(table)).toHaveLength(0)
    }
    expect(await db.select().from(schema.stocks)).toHaveLength(1)
  })
})
