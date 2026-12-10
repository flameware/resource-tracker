import { describe, expect, it } from "vitest"

import { heatStep, HEAT_SCALES } from "./heatmap"

describe("heatStep", () => {
  it("상승은 초록, 하락은 빨강이고 크기에 따라 1~3단계로 진해진다", () => {
    expect(heatStep(0.05, "1y")).toEqual({ tone: "up", level: 1 })
    expect(heatStep(0.15, "1y")).toEqual({ tone: "up", level: 2 })
    expect(heatStep(0.45, "1y")).toEqual({ tone: "up", level: 3 })
    expect(heatStep(-0.05, "1y")).toEqual({ tone: "down", level: 1 })
    expect(heatStep(-0.45, "1y")).toEqual({ tone: "down", level: 3 })
  })

  it("단계의 경계값은 위 단계에 속한다", () => {
    expect(heatStep(0.1, "1y")).toEqual({ tone: "up", level: 2 })
    expect(heatStep(-0.3, "1y")).toEqual({ tone: "down", level: 3 })
  })

  it("기간이 짧을수록 작은 움직임도 진하게 칠한다", () => {
    expect(heatStep(0.12, "1m")).toEqual({ tone: "up", level: 3 })
    expect(heatStep(0.12, "1y")).toEqual({ tone: "up", level: 2 })
    expect(heatStep(0.12, "5y")).toEqual({ tone: "up", level: 1 })
  })

  it("변동률이 없으면 none, 표시상 0.0%면 flat이고 둘 다 0단계다", () => {
    expect(heatStep(null, "1y")).toEqual({ tone: "none", level: 0 })
    expect(heatStep(0, "1m")).toEqual({ tone: "flat", level: 0 })
    expect(heatStep(0.0004, "1m")).toEqual({ tone: "flat", level: 0 })
  })

  it("기간마다 범례용 경계값 두 개를 오름차순으로 둔다", () => {
    for (const scale of Object.values(HEAT_SCALES)) {
      expect(scale).toHaveLength(2)
      expect(scale[0]).toBeLessThan(scale[1])
    }
  })
})
