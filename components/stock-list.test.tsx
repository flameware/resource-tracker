import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import type { StockListItem } from "@/lib/stocks"

import { StockListView } from "./stock-list"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))

const copper = { slug: "copper", nameKo: "구리" }
const lithium = { slug: "lithium", nameKo: "리튬" }

const STOCKS: StockListItem[] = [
  {
    market: "KR",
    ticker: "005490",
    name: "POSCO홀딩스",
    productType: "stock",
    exposures: [
      { resource: lithium, relation: "producer" },
      { resource: copper, relation: "consumer" },
    ],
  },
  {
    market: "US",
    ticker: "FCX",
    name: "Freeport-McMoRan",
    productType: "stock",
    exposures: [{ resource: copper, relation: "producer" }],
  },
  {
    market: "US",
    ticker: "LIT",
    name: "Global X Lithium",
    productType: "etf",
    exposures: [{ resource: lithium, relation: "tracker" }],
  },
]

function text(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

describe("StockListView", () => {
  it("걸린 필터에 맞는 종목만 상세 링크와 함께 보여주고, 몇 개인지 적는다", () => {
    const html = renderToStaticMarkup(
      <StockListView stocks={STOCKS} filter={{ resource: "lithium" }} />
    )
    expect(html).toMatch(/href="\/stocks\/kr\/005490"/)
    expect(html).toMatch(/href="\/stocks\/us\/LIT"/)
    expect(html).not.toMatch(/href="\/stocks\/us\/FCX"/)
    expect(text(html)).toContain("종목 2개")
  })

  it("행마다 노출한 자원과 관계 유형을 적는다", () => {
    const html = text(
      renderToStaticMarkup(<StockListView stocks={STOCKS} filter={{}} />)
    )
    expect(html).toMatch(/POSCO홀딩스 005490 .*리튬 생산자 .*구리 소비자/)
  })

  it("필터 선택지는 다른 필터를 유지한 채 바꾸는 주소이고, 고른 값은 현재 항목으로 표시한다", () => {
    const html = renderToStaticMarkup(
      <StockListView
        stocks={STOCKS}
        filter={{ market: "US", resource: "lithium" }}
      />
    )
    expect(html).toMatch(
      /<a [^>]*aria-current="true"[^>]*href="\/stocks\?market=US&amp;resource=lithium"[^>]*>미국<\/a>|<a [^>]*href="\/stocks\?market=US&amp;resource=lithium"[^>]*aria-current="true"[^>]*>미국<\/a>/
    )
    expect(html).toContain(
      'href="/stocks?market=US&amp;type=etp&amp;resource=lithium"'
    )
    expect(html).toContain('href="/stocks?resource=lithium"')
  })

  it("맞는 종목이 없으면 필터를 풀라고 안내한다", () => {
    const html = renderToStaticMarkup(
      <StockListView
        stocks={STOCKS}
        filter={{ market: "KR", relation: "tracker" }}
      />
    )
    expect(text(html)).toContain("조건에 맞는 종목이 없습니다")
    expect(html).toContain('href="/stocks"')
  })
})
