import { beforeAll, describe, expect, it } from "vitest"

import { createTestDb, type TestDb } from "../test-db"
import { exposures, resources, stocks } from "../schema"
import { getStock, listStockItems, listStockParams } from "./stocks"

let db: TestDb

beforeAll(async () => {
  db = await createTestDb()
  const [copper, lithium, nickel] = await db
    .insert(resources)
    .values([
      {
        slug: "copper",
        kind: "element",
        nameKo: "구리",
        nameEn: "Copper",
        symbol: "Cu",
        atomicNumber: 29,
        gridRow: 4,
        gridCol: 11,
        grade: "A",
      },
      {
        slug: "lithium",
        kind: "element",
        nameKo: "리튬",
        nameEn: "Lithium",
        symbol: "Li",
        atomicNumber: 3,
        gridRow: 2,
        gridCol: 1,
        grade: "B",
      },
      {
        slug: "nickel",
        kind: "element",
        nameKo: "니켈",
        nameEn: "Nickel",
        symbol: "Ni",
        atomicNumber: 28,
        gridRow: 4,
        gridCol: 10,
        grade: "A",
      },
    ])
    .returning({ id: resources.id })
  const [posco, fcx] = await db
    .insert(stocks)
    .values([
      {
        market: "KR",
        ticker: "005490",
        name: "POSCO홀딩스",
        productType: "stock",
      },
      {
        market: "US",
        ticker: "FCX",
        name: "Freeport-McMoRan",
        productType: "stock",
      },
      {
        market: "US",
        ticker: "BRK.B",
        name: "Berkshire Hathaway",
        productType: "stock",
      },
      {
        market: "US",
        ticker: "SGOL",
        name: "abrdn Physical Gold Shares ETF",
        productType: "etf",
      },
    ])
    .returning({ id: stocks.id })
  await db.insert(exposures).values([
    {
      resourceId: lithium!.id,
      stockId: posco!.id,
      relation: "producer",
      intensity: "high",
      rationale: "리튬 광산 지분",
      reviewStatus: "reviewed",
    },
    {
      resourceId: nickel!.id,
      stockId: posco!.id,
      relation: "producer",
      intensity: "medium",
      rationale: "니켈 정련",
    },
    {
      resourceId: nickel!.id,
      stockId: posco!.id,
      relation: "consumer",
      intensity: "low",
      rationale: "스테인리스 원료",
    },
    {
      resourceId: copper!.id,
      stockId: fcx!.id,
      relation: "producer",
      intensity: "high",
      rationale: "세계 최대 구리 광산",
    },
  ])
})

describe("listStockItems", () => {
  it("노출이 없는 종목까지 시장·이름(대소문자 무시) 순으로, 노출한 자원과 관계 유형을 붙여 준다", async () => {
    const items = await listStockItems(db)
    expect(
      items.map((s) => [
        s.market,
        s.ticker,
        s.exposures.map((e) => `${e.resource.slug}:${e.relation}`),
      ])
    ).toEqual([
      [
        "KR",
        "005490",
        ["nickel:producer", "nickel:consumer", "lithium:producer"],
      ],
      ["US", "SGOL", []],
      ["US", "BRK.B", []],
      ["US", "FCX", ["copper:producer"]],
    ])
  })
})

describe("listStockParams", () => {
  it("정적 생성용으로 시장(소문자)과 티커를 준다", async () => {
    expect(await listStockParams(db)).toEqual([
      { market: "kr", ticker: "005490" },
      { market: "us", ticker: "BRK.B" },
      { market: "us", ticker: "FCX" },
      { market: "us", ticker: "SGOL" },
    ])
  })
})

describe("getStock", () => {
  it("한 종목이 걸린 자원 전체를, 자원마다 관계 유형별 노출도·근거 메모·초안 여부와 함께 준다", async () => {
    const stock = await getStock("KR", "005490", db)
    expect(stock).toMatchObject({
      market: "KR",
      ticker: "005490",
      name: "POSCO홀딩스",
      productType: "stock",
    })
    expect(stock!.exposures).toEqual([
      {
        resource: { slug: "nickel", nameKo: "니켈", symbol: "Ni" },
        relation: "producer",
        intensity: "medium",
        rationale: "니켈 정련",
        reviewStatus: "draft",
      },
      {
        resource: { slug: "nickel", nameKo: "니켈", symbol: "Ni" },
        relation: "consumer",
        intensity: "low",
        rationale: "스테인리스 원료",
        reviewStatus: "draft",
      },
      {
        resource: { slug: "lithium", nameKo: "리튬", symbol: "Li" },
        relation: "producer",
        intensity: "high",
        rationale: "리튬 광산 지분",
        reviewStatus: "reviewed",
      },
    ])
  })

  it("시장이 다르거나 없는 티커면 null이다", async () => {
    expect(await getStock("US", "005490", db)).toBeNull()
    expect(await getStock("KR", "NOPE", db)).toBeNull()
  })
})
