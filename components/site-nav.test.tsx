import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

const pathname = vi.hoisted(() => ({ current: "/" }))
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

import { SiteNav } from "./site-nav"

function links(path: string) {
  pathname.current = path
  const html = renderToStaticMarkup(<SiteNav />)
  return [...html.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map(([tag, text]) => ({
    text,
    href: /href="([^"]+)"/.exec(tag)?.[1],
    current: /aria-current="([^"]+)"/.exec(tag)?.[1] ?? null,
  }))
}

describe("SiteNav", () => {
  it("주기율표, 비원소 자원, 종목을 오간다", () => {
    expect(links("/")).toEqual([
      { text: "주기율표", href: "/", current: "page" },
      { text: "비원소 자원", href: "/non-elements", current: null },
      { text: "종목", href: "/stocks", current: null },
    ])
  })

  it("지금 보는 화면을 현재 페이지로 표시한다", () => {
    expect(links("/non-elements").map((l) => l.current)).toEqual([
      null,
      "page",
      null,
    ])
    expect(links("/stocks/kr/010130").map((l) => l.current)).toEqual([
      null,
      null,
      "page",
    ])
  })
})
