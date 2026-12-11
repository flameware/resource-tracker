import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { StockDetail } from "@/db/queries/stocks"

import { StockDetailView } from "./stock-detail"

const posco: StockDetail = {
  market: "KR",
  ticker: "005490",
  name: "POSCO홀딩스",
  productType: "stock",
  exposures: [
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
      reviewStatus: "reviewed",
    },
    {
      resource: { slug: "lithium", nameKo: "리튬", symbol: "Li" },
      relation: "producer",
      intensity: "high",
      rationale: "리튬 광산 지분",
      reviewStatus: "reviewed",
    },
  ],
}

function text(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

describe("StockDetailView", () => {
  const html = renderToStaticMarkup(<StockDetailView stock={posco} />)

  it("시세는 저장하지 않고 시장에 맞는 외부 시세 화면으로 보낸다", () => {
    expect(html).toContain(
      'href="https://finance.naver.com/item/main.naver?code=005490"'
    )
    expect(text(html)).toContain("005490 · 한국 · 주식")
  })

  it("걸린 자원마다 자원 상세로 가는 링크를 한 번씩 둔다", () => {
    expect(html.match(/href="\/resources\/nickel"/g)).toHaveLength(1)
    expect(html.match(/href="\/resources\/lithium"/g)).toHaveLength(1)
  })

  it("한 자원에 관계 유형이 여럿이면 노출마다 관계 유형·노출도·근거 메모·초안 여부를 따로 적는다", () => {
    const body = text(html)
    expect(body).toContain("니켈 Ni")
    expect(body).toMatch(
      /니켈 Ni.*생산자 노출도 중 초안 니켈 정련.*소비자 노출도 하 스테인리스 원료.*리튬 Li.*생산자 노출도 상 리튬 광산 지분/
    )
    expect(body.match(/초안/g)).toHaveLength(1)
  })

  it("노출이 없으면 아직 연결된 자원이 없다고 적는다", () => {
    const empty = renderToStaticMarkup(
      <StockDetailView stock={{ ...posco, exposures: [] }} />
    )
    expect(text(empty)).toContain("연결된 자원이 아직 없습니다")
  })
})
