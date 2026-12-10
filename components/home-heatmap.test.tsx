import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { HeatElement } from "@/lib/elements"

import { HomeHeatmap } from "./home-heatmap"

const copper: HeatElement = {
  slug: "copper",
  symbol: "Cu",
  nameKo: "구리",
  atomicNumber: 29,
  gridRow: 4,
  gridCol: 11,
  grade: "A",
  primaryCategory: { slug: "base-metals", nameKo: "비철금속", sortOrder: 2 },
  rates: { "1m": -0.0964, "1y": 0.2127, "5y": 0.3425 },
}

describe("HomeHeatmap", () => {
  const html = renderToStaticMarkup(<HomeHeatmap elements={[copper]} />)

  it("처음에는 1년 변동률로 칠한다", () => {
    expect(html).toContain(
      'aria-label="구리 Cu, 원자번호 29, A등급, 1년 +21.3%"'
    )
    expect(html).not.toContain("1개월 −9.6%")
  })

  it("기간 전환에 세 기간이 있고 1년이 골라져 있다", () => {
    expect(html).toContain('aria-label="변동률 기간"')
    for (const label of ["1개월", "1년", "5년"]) {
      expect(html).toContain(`>${label}<`)
    }
    expect(html).toMatch(/aria-checked="true"[^>]*>1년</)
  })

  it("범례가 1년 기준의 색 단계 경계를 보여준다", () => {
    expect(html).toContain('aria-label="색 범례"')
    expect(html).toContain("+30% 이상")
    expect(html).toContain("−30% 이하")
    expect(html).toContain("+10~30%")
    expect(html).toContain("변동률 없음")
  })
})
