import { describe, expect, it } from "vitest"

import {
  chartRange,
  formatChange,
  formatMonth,
  formatUsd,
  priceBasis,
  priceSourceCredit,
} from "./format"

describe("formatChange", () => {
  it("부호를 붙인 백분율 한 자리", () => {
    expect(formatChange(0.21268)).toBe("+21.3%")
    expect(formatChange(-0.09643)).toBe("−9.6%")
    expect(formatChange(0)).toBe("0.0%")
    expect(formatChange(-0.00001)).toBe("0.0%")
  })
})

describe("formatUsd", () => {
  it("1,000달러 이상은 정수, 그 아래는 소수 둘째 자리", () => {
    expect(formatUsd(13109)).toBe("$13,109")
    expect(formatUsd(122846.4)).toBe("$122,846")
    expect(formatUsd(90.6)).toBe("$90.60")
    expect(formatUsd(13.109)).toBe("$13.11")
  })
})

describe("formatMonth", () => {
  it("연월만 쓴다", () => {
    expect(formatMonth("2026-11-01")).toBe("2026년 11월")
  })
})

describe("chartRange", () => {
  const points = [
    { month: "2020-11-01", value: 1 },
    { month: "2021-11-01", value: 2 },
    { month: "2021-12-01", value: 3 },
    { month: "2025-11-01", value: 4 },
    { month: "2025-12-01", value: 5 },
    { month: "2026-11-01", value: 6 },
  ]

  it("최신 월부터 그 기간 전 달까지 자른다", () => {
    expect(chartRange(points, "1y").map((p) => p.value)).toEqual([4, 5, 6])
    expect(chartRange(points, "5y").map((p) => p.value)).toEqual([
      2, 3, 4, 5, 6,
    ])
    expect(chartRange(points, "all")).toHaveLength(6)
    expect(chartRange([], "1y")).toEqual([])
  })
})

describe("priceSourceCredit", () => {
  it("Pink Sheet는 정식 이름과 CC BY 4.0을 밝힌다", () => {
    expect(priceSourceCredit("pink_sheet")).toMatchObject({
      name: "World Bank Commodity Price Data (The Pink Sheet)",
      license: { name: "CC BY 4.0" },
    })
  })

  it("IMF는 이용 조건이 요구하는 출처 표기와 자료 링크를 밝힌다", () => {
    expect(priceSourceCredit("imf")).toEqual({
      name: "International Monetary Fund, Primary Commodity Prices",
      url: "https://www.imf.org/en/research/commodity-prices",
    })
  })

  it("IMF 월 가격은 월평균이다", () => {
    expect(priceBasis("imf")).toBe("월평균")
  })

  it("관세청 갈륨 수입 단가는 관세청 수출입무역통계와 공공데이터포털 자료 링크를 밝히고 3개월 수입 단가다", () => {
    expect(priceSourceCredit("customs_kr")).toEqual({
      name: "관세청 수출입무역통계(공공데이터포털)",
      url: "https://www.data.go.kr/data/15100475/openapi.do",
    })
    expect(priceBasis("customs_kr")).toBe("3개월 수입 단가")
  })

  it("FRED와 모르는 출처도 이름을 낸다", () => {
    expect(priceSourceCredit("fred").name).toContain("FRED")
    expect(priceSourceCredit("수동 입력")).toEqual({ name: "수동 입력" })
  })
})
