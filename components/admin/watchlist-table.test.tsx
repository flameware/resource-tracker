import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { WatchlistTable } from "./watchlist-table"

const text = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")

describe("WatchlistTable", () => {
  it("자원마다 상세 링크, 기준 월, 1개월·1년·5년 변동률을 보여준다", () => {
    const html = renderToStaticMarkup(
      <WatchlistTable
        resources={[
          {
            slug: "copper",
            nameKo: "구리",
            symbol: "Cu",
            change: {
              latest: { month: "2026-11-01", value: 13200 },
              rates: { "1m": 0.1, "1y": -0.25, "5y": null },
            },
          },
        ]}
      />
    )

    expect(html).toContain('href="/resources/copper"')
    expect(text(html)).toContain("구리")
    expect(text(html)).toContain("2026년 11월")
    expect(text(html)).toContain("+10.0%")
    expect(text(html)).toContain("−25.0%")
    expect(text(html)).toContain("비교할 가격 없음")
  })

  it("가격이 없는 자원도 목록에 남긴다", () => {
    const html = renderToStaticMarkup(
      <WatchlistTable
        resources={[
          { slug: "lithium", nameKo: "리튬", symbol: "Li", change: null },
        ]}
      />
    )
    expect(text(html)).toContain("리튬")
    expect(text(html)).toContain("가격 없음")
  })

  it("관심 자원이 없으면 표시하는 방법을 알려준다", () => {
    const html = renderToStaticMarkup(<WatchlistTable resources={[]} />)
    expect(text(html)).toContain("관심 자원이 없습니다")
  })
})
