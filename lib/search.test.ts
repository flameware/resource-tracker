import { describe, expect, it } from "vitest"

import { resourceHref, search, stockHref, type SearchCatalog } from "./search"

const CATALOG: SearchCatalog = {
  resources: [
    { slug: "carbon", nameKo: "탄소", nameEn: "Carbon", symbol: "C" },
    { slug: "copper", nameKo: "구리", nameEn: "Copper", symbol: "Cu" },
    { slug: "curium", nameKo: "퀴륨", nameEn: "Curium", symbol: "Cm" },
    { slug: "crude-oil", nameKo: "원유", nameEn: "Crude Oil", symbol: null },
    {
      slug: "natural-gas",
      nameKo: "천연가스",
      nameEn: "Natural Gas",
      symbol: null,
    },
  ],
  stocks: [
    {
      market: "US",
      ticker: "FCX",
      name: "Freeport-McMoRan",
      productType: "stock",
    },
    {
      market: "US",
      ticker: "CPER",
      name: "United States Copper Index Fund",
      productType: "etf",
    },
    { market: "KR", ticker: "005930", name: "삼성전자", productType: "stock" },
    { market: "KR", ticker: "010130", name: "고려아연", productType: "stock" },
  ],
}

const slugs = (query: string) =>
  search(CATALOG, query).resources.map((r) => r.slug)
const tickers = (query: string) =>
  search(CATALOG, query).stocks.map((s) => s.ticker)

describe("search", () => {
  it("한국어 이름으로 자원을 찾는다", () => {
    expect(slugs("구리")).toEqual(["copper"])
  })

  it("영문 이름으로 자원을 찾고, 대소문자를 가리지 않는다", () => {
    expect(slugs("copper")).toEqual(["copper"])
    expect(slugs("COPPER")).toEqual(["copper"])
  })

  it("원소 기호가 정확히 맞는 자원을 맨 앞에 둔다", () => {
    expect(slugs("Cu")[0]).toBe("copper")
    expect(slugs("cu")[0]).toBe("copper")
    expect(slugs("c")[0]).toBe("carbon")
  })

  it("공백을 무시한다", () => {
    expect(slugs("crudeoil")).toEqual(["crude-oil"])
    expect(slugs(" 천연 가스 ")).toEqual(["natural-gas"])
  })

  it("티커로 종목을 찾는다", () => {
    expect(tickers("fcx")).toEqual(["FCX"])
    expect(tickers("005930")).toEqual(["005930"])
  })

  it("이름 일부로 종목을 찾는다", () => {
    expect(tickers("삼성")).toEqual(["005930"])
    expect(tickers("mcmoran")).toEqual(["FCX"])
  })

  it("자원과 종목을 나눠 돌려준다", () => {
    const result = search(CATALOG, "copper")
    expect(result.resources.map((r) => r.slug)).toEqual(["copper"])
    expect(result.stocks.map((s) => s.ticker)).toEqual(["CPER"])
  })

  it("빈 검색어는 아무것도 찾지 않는다", () => {
    expect(search(CATALOG, "  ")).toEqual({ resources: [], stocks: [] })
  })
})

describe("상세 경로", () => {
  it("자원은 /resources/<slug>, 종목은 /stocks/<market>/<ticker>다", () => {
    expect(resourceHref({ slug: "copper" })).toBe("/resources/copper")
    expect(stockHref({ market: "KR", ticker: "005930" })).toBe(
      "/stocks/KR/005930"
    )
    expect(stockHref({ market: "US", ticker: "BRK.B" })).toBe(
      "/stocks/US/BRK.B"
    )
  })
})
