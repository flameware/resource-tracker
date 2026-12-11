import { describe, expect, it } from "vitest"

import {
  filterStocks,
  parseStockFilter,
  stockDetailHref,
  stocksHref,
  type StockListItem,
} from "./stocks"

function stock(
  ticker: string,
  over: Partial<StockListItem> = {}
): StockListItem {
  return {
    market: "KR",
    ticker,
    name: ticker,
    productType: "stock",
    exposures: [],
    ...over,
  }
}

const copper = { slug: "copper", nameKo: "구리" }
const lithium = { slug: "lithium", nameKo: "리튬" }

const STOCKS: StockListItem[] = [
  stock("POSCO", {
    exposures: [
      { resource: lithium, relation: "producer" },
      { resource: copper, relation: "consumer" },
    ],
  }),
  stock("LSCABLE", { exposures: [{ resource: copper, relation: "consumer" }] }),
  stock("COPPERETN", {
    productType: "etn",
    exposures: [{ resource: copper, relation: "tracker" }],
  }),
  stock("FCX", {
    market: "US",
    exposures: [{ resource: copper, relation: "producer" }],
  }),
  stock("LIT", {
    market: "US",
    productType: "etf",
    exposures: [{ resource: lithium, relation: "tracker" }],
  }),
  stock("NOEXPOSURE"),
]

const tickers = (items: StockListItem[]) => items.map((s) => s.ticker)

describe("filterStocks", () => {
  it("필터가 없으면 노출이 없는 종목까지 전부 보여준다", () => {
    expect(tickers(filterStocks(STOCKS, {}))).toEqual([
      "POSCO",
      "LSCABLE",
      "COPPERETN",
      "FCX",
      "LIT",
      "NOEXPOSURE",
    ])
  })

  it("시장과 상품 유형을 함께 걸면 둘 다 맞는 종목만 남는다. ETF/ETN은 한 유형이다", () => {
    expect(
      tickers(filterStocks(STOCKS, { market: "KR", type: "etp" }))
    ).toEqual(["COPPERETN"])
    expect(
      tickers(filterStocks(STOCKS, { market: "US", type: "stock" }))
    ).toEqual(["FCX"])
  })

  it("자원으로 거르면 그 자원에 노출된 종목만 남는다", () => {
    expect(tickers(filterStocks(STOCKS, { resource: "lithium" }))).toEqual([
      "POSCO",
      "LIT",
    ])
  })

  it("관계 유형과 자원은 같은 노출 하나에서 함께 맞아야 한다", () => {
    // POSCO는 리튬의 생산자이고 구리의 소비자다. 구리 생산자는 아니다.
    expect(
      tickers(
        filterStocks(STOCKS, { relation: "producer", resource: "copper" })
      )
    ).toEqual(["FCX"])
    expect(
      tickers(
        filterStocks(STOCKS, { relation: "consumer", resource: "copper" })
      )
    ).toEqual(["POSCO", "LSCABLE"])
  })

  it("네 필터를 모두 걸 수 있고, 맞는 종목이 없으면 빈 목록이다", () => {
    expect(
      tickers(
        filterStocks(STOCKS, {
          market: "US",
          type: "etp",
          relation: "tracker",
          resource: "lithium",
        })
      )
    ).toEqual(["LIT"])
    expect(
      filterStocks(STOCKS, {
        market: "KR",
        type: "etp",
        relation: "tracker",
        resource: "lithium",
      })
    ).toEqual([])
  })
})

describe("필터 URL", () => {
  it("쿼리에서 필터를 읽고, 모르는 값은 버린다", () => {
    expect(
      parseStockFilter(
        new URLSearchParams(
          "market=US&type=etp&relation=tracker&resource=copper"
        )
      )
    ).toEqual({
      market: "US",
      type: "etp",
      relation: "tracker",
      resource: "copper",
    })
    expect(
      parseStockFilter(
        new URLSearchParams("market=JP&type=bond&relation=x&resource=")
      )
    ).toEqual({})
  })

  it("필터를 공유할 수 있는 주소로 만들고, 같은 주소를 다시 읽으면 같은 필터다", () => {
    const filter = {
      market: "KR",
      relation: "consumer",
      resource: "copper",
    } as const
    const href = stocksHref(filter)
    expect(href).toBe("/stocks?market=KR&relation=consumer&resource=copper")
    expect(parseStockFilter(new URL(href, "http://x").searchParams)).toEqual(
      filter
    )
    expect(stocksHref({})).toBe("/stocks")
  })
})

describe("stockDetailHref", () => {
  it("시장은 소문자로, 티커는 그대로 경로에 넣는다", () => {
    expect(stockDetailHref("KR", "005490")).toBe("/stocks/kr/005490")
    expect(stockDetailHref("US", "BRK.B")).toBe("/stocks/us/BRK.B")
  })
})
