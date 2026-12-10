import { describe, expect, it } from "vitest"

import { changeRates, type PriceRow } from "./change-rate"

const confirmed = (month: string, value: number): PriceRow => ({
  month,
  value,
  status: "confirmed",
})

describe("changeRates", () => {
  it("최신 확정 월과 1개월·1년·5년 전 확정 월을 비교한다", () => {
    const summary = changeRates([
      confirmed("2021-11-01", 9765),
      confirmed("2025-11-01", 10810),
      confirmed("2026-10-01", 14508),
      confirmed("2026-11-01", 13109),
    ])

    expect(summary.latest).toEqual({ month: "2026-11-01", value: 13109 })
    expect(summary.rates["1m"]).toBeCloseTo(-0.09643, 4)
    expect(summary.rates["1y"]).toBeCloseTo(0.21268, 4)
    expect(summary.rates["5y"]).toBeCloseTo(0.34245, 4)
  })

  it("그 기간 전의 달이 없으면 그 변동률은 비운다", () => {
    const summary = changeRates([
      confirmed("2026-10-01", 100),
      confirmed("2026-11-01", 110),
    ])

    expect(summary.rates).toEqual({
      "1m": expect.closeTo(0.1, 6),
      "1y": null,
      "5y": null,
    })
  })

  it("근처 달로 대신하지 않는다", () => {
    const summary = changeRates([
      confirmed("2025-10-01", 100),
      confirmed("2026-11-01", 110),
    ])

    expect(summary.rates["1y"]).toBeNull()
  })

  it("보류 가격은 최신 월로도 비교 월로도 쓰지 않는다", () => {
    const summary = changeRates([
      confirmed("2025-11-01", 50),
      confirmed("2026-09-01", 90),
      { month: "2026-10-01", value: 100, status: "confirmed" },
      { month: "2025-10-01", value: 80, status: "held" },
      { month: "2026-11-01", value: 300, status: "held" },
      { month: "2026-12-01", value: null, status: "held" },
    ])

    expect(summary.latest).toEqual({ month: "2026-10-01", value: 100 })
    expect(summary.rates["1m"]).toBeCloseTo(100 / 90 - 1, 6)
    expect(summary.rates["1y"]).toBeNull()
  })

  it("확정 가격이 없으면 최신 가격도 변동률도 없다", () => {
    expect(
      changeRates([{ month: "2026-11-01", value: null, status: "held" }])
    ).toEqual({ latest: null, rates: { "1m": null, "1y": null, "5y": null } })
    expect(changeRates([]).latest).toBeNull()
  })

  it("입력 순서와 무관하다", () => {
    const summary = changeRates([
      confirmed("2026-11-01", 120),
      confirmed("2021-11-01", 60),
      confirmed("2026-10-01", 100),
    ])

    expect(summary.latest?.month).toBe("2026-11-01")
    expect(summary.rates["5y"]).toBeCloseTo(1, 6)
  })
})
