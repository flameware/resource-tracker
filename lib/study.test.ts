import { describe, expect, it } from "vitest"

import {
  countryName,
  groupExposures,
  quoteUrl,
  sharesWithRest,
  type ExposureItem,
} from "./study"

function exposure(over: Partial<ExposureItem>): ExposureItem {
  return {
    market: "KR",
    ticker: "000000",
    name: "종목",
    productType: "stock",
    relation: "producer",
    intensity: "medium",
    rationale: "근거",
    reviewStatus: "draft",
    ...over,
  }
}

describe("groupExposures", () => {
  it("시장(한국, 미국)과 관계 유형(생산자, 소비자, 추종 상품) 순으로 묶고, 빈 묶음은 뺀다", () => {
    const groups = groupExposures([
      exposure({ market: "US", ticker: "CPER", relation: "tracker" }),
      exposure({ market: "KR", ticker: "001", relation: "consumer" }),
      exposure({ market: "US", ticker: "FCX", relation: "producer" }),
      exposure({ market: "KR", ticker: "002", relation: "producer" }),
    ])

    expect(
      groups.map((g) => [
        g.label,
        g.relations.map((r) => [r.label, r.exposures.map((e) => e.ticker)]),
      ])
    ).toEqual([
      [
        "한국",
        [
          ["생산자", ["002"]],
          ["소비자", ["001"]],
        ],
      ],
      [
        "미국",
        [
          ["생산자", ["FCX"]],
          ["추종 상품", ["CPER"]],
        ],
      ],
    ])
  })

  it("한 묶음 안에서는 노출도가 높은 종목을 먼저 둔다", () => {
    const [kr] = groupExposures([
      exposure({ ticker: "low", intensity: "low" }),
      exposure({ ticker: "high", intensity: "high" }),
      exposure({ ticker: "medium", intensity: "medium" }),
    ])

    expect(kr!.relations[0]!.exposures.map((e) => e.ticker)).toEqual([
      "high",
      "medium",
      "low",
    ])
  })

  it("노출이 없으면 묶음도 없다", () => {
    expect(groupExposures([])).toEqual([])
  })
})

describe("sharesWithRest", () => {
  it("비중이 큰 순으로 나열하고, 합계가 100%에 못 미치면 나머지를 '기타'로 묶는다", () => {
    expect(
      sharesWithRest([
        { label: "페루", share: 10 },
        { label: "칠레", share: 24 },
        { label: "콩고민주공화국", share: 14.5 },
      ])
    ).toEqual([
      { label: "칠레", share: 24 },
      { label: "콩고민주공화국", share: 14.5 },
      { label: "페루", share: 10 },
      { label: "기타", share: 51.5, rest: true },
    ])
  })

  it("합계가 100%면 '기타'를 붙이지 않는다", () => {
    const rows = sharesWithRest([
      { label: "전선", share: 33.3 },
      { label: "건설", share: 66.7 },
    ])
    expect(rows.map((r) => r.label)).toEqual(["건설", "전선"])
  })
})

describe("countryName", () => {
  it("ISO 국가 코드를 한글 이름으로 바꾼다", () => {
    expect(countryName("CL")).toBe("칠레")
    expect(countryName("CN")).toBe("중국")
    expect(countryName("US")).toBe("미국")
  })

  it("한국에서 흔히 쓰는 이름을 쓴다", () => {
    expect(countryName("CD")).toBe("콩고민주공화국")
    expect(countryName("AU")).toBe("호주")
    expect(countryName("KR")).toBe("한국")
  })
})

describe("quoteUrl", () => {
  it("한국 종목은 네이버증권 종목 페이지로 간다", () => {
    expect(quoteUrl("KR", "010130")).toBe(
      "https://finance.naver.com/item/main.naver?code=010130"
    )
  })

  it("미국 종목은 Yahoo Finance 시세 페이지로 간다", () => {
    expect(quoteUrl("US", "FCX")).toBe("https://finance.yahoo.com/quote/FCX")
    expect(quoteUrl("US", "BRK.B")).toBe(
      "https://finance.yahoo.com/quote/BRK-B"
    )
  })
})
