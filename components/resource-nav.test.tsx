import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ResourceNav } from "./resource-nav"

function links(html: string) {
  return [...html.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map(([tag, text]) => ({
    text,
    href: /href="([^"]+)"/.exec(tag)?.[1],
    current: /aria-current="([^"]+)"/.exec(tag)?.[1] ?? null,
  }))
}

describe("ResourceNav", () => {
  it("주기율표 홈과 비원소 자원 탭을 오간다", () => {
    const html = renderToStaticMarkup(<ResourceNav current="elements" />)
    expect(html).toContain('aria-label="자원 보기"')
    expect(links(html)).toEqual([
      { text: "주기율표", href: "/", current: "page" },
      { text: "비원소 자원", href: "/non-elements", current: null },
    ])
  })

  it("비원소 탭에서는 그 링크를 현재 페이지로 표시한다", () => {
    const html = renderToStaticMarkup(<ResourceNav current="non-elements" />)
    expect(links(html).map((l) => l.current)).toEqual([null, "page"])
  })
})
