import { beforeAll, describe, expect, it } from "vitest"

import { search } from "@/lib/search"

import { createTestDb, type TestDb } from "../test-db"
import { resources, stocks } from "../schema"
import { listSearchCatalog } from "./search"

let db: TestDb

beforeAll(async () => {
  db = await createTestDb()
  await db.insert(resources).values([
    {
      slug: "copper",
      kind: "element",
      nameKo: "구리",
      nameEn: "Copper",
      symbol: "Cu",
      atomicNumber: 29,
      gridRow: 4,
      gridCol: 11,
    },
    {
      slug: "crude-oil",
      kind: "non_element",
      nameKo: "원유",
      nameEn: "Crude Oil",
    },
  ])
  await db.insert(stocks).values([
    {
      market: "US",
      ticker: "FCX",
      name: "Freeport-McMoRan",
      productType: "stock",
    },
    { market: "KR", ticker: "010130", name: "고려아연", productType: "stock" },
  ])
})

describe("listSearchCatalog", () => {
  it("원소·비원소 자원과 종목을 모두 검색 목록에 담는다", async () => {
    const catalog = await listSearchCatalog(db)
    expect(catalog.resources).toEqual(
      expect.arrayContaining([
        { slug: "copper", nameKo: "구리", nameEn: "Copper", symbol: "Cu" },
        {
          slug: "crude-oil",
          nameKo: "원유",
          nameEn: "Crude Oil",
          symbol: null,
        },
      ])
    )
    expect(catalog.stocks).toEqual(
      expect.arrayContaining([
        {
          market: "US",
          ticker: "FCX",
          name: "Freeport-McMoRan",
          productType: "stock",
        },
        {
          market: "KR",
          ticker: "010130",
          name: "고려아연",
          productType: "stock",
        },
      ])
    )
  })

  it("DB에서 읽은 목록으로 구리, copper, Cu, 티커, 종목 이름 일부가 찾아진다", async () => {
    const catalog = await listSearchCatalog(db)
    for (const query of ["구리", "copper", "Cu"]) {
      expect(search(catalog, query).resources[0]?.slug).toBe("copper")
    }
    expect(search(catalog, "fcx").stocks.map((s) => s.ticker)).toEqual(["FCX"])
    expect(search(catalog, "고려").stocks.map((s) => s.ticker)).toEqual([
      "010130",
    ])
  })
})
