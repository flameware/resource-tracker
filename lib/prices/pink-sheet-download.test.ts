import { describe, expect, it } from "vitest"

import {
  downloadPinkSheet,
  downloadPinkSheetIfModified,
  findMonthlyFileUrl,
  PINK_SHEET_PAGE_URL,
  PinkSheetError,
} from "./pink-sheet"

const MONTHLY =
  "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx"
const ANNUAL = MONTHLY.replace("Monthly", "Annual")

function page(...hrefs: string[]): string {
  return `<table><tr>${hrefs
    .map((h) => `<td><a href="${h}">prices</a><br>December 2026 (XLS)</td>`)
    .join("")}</tr></table>`
}

describe("findMonthlyFileUrl", () => {
  it("페이지에서 월별 xlsx 링크를 찾는다", () => {
    expect(findMonthlyFileUrl(page(ANNUAL, MONTHLY, MONTHLY))).toBe(MONTHLY)
  })

  it("링크가 없으면 실패한다", () => {
    expect(() => findMonthlyFileUrl(page(ANNUAL))).toThrow(PinkSheetError)
  })

  it("서로 다른 링크가 여럿이면 실패한다", () => {
    const other = MONTHLY.replace("0050012026", "0050012025")
    expect(() => findMonthlyFileUrl(page(MONTHLY, other))).toThrow(/found 2/)
  })
})

describe("downloadPinkSheet", () => {
  function fakeFetch(responses: Record<string, () => Response>) {
    const calls: string[] = []
    const fetch = async (input: string | URL | Request) => {
      const url = String(input)
      calls.push(url)
      const response = responses[url]
      if (!response) throw new Error(`unexpected ${url}`)
      return response()
    }
    return { fetch: fetch as typeof globalThis.fetch, calls }
  }

  it("페이지에서 찾은 파일을 내려받고 Last-Modified를 함께 돌려준다", async () => {
    const { fetch, calls } = fakeFetch({
      [PINK_SHEET_PAGE_URL]: () => new Response(page(ANNUAL, MONTHLY)),
      [MONTHLY]: () =>
        new Response(new Uint8Array([1, 2, 3]), {
          headers: { "last-modified": "Wed, 02 Dec 2026 20:08:47 GMT" },
        }),
    })

    const file = await downloadPinkSheet(fetch)

    expect(calls).toEqual([PINK_SHEET_PAGE_URL, MONTHLY])
    expect(file.url).toBe(MONTHLY)
    expect(file.lastModified?.toISOString()).toBe("2026-12-02T20:08:47.000Z")
    expect([...file.data]).toEqual([1, 2, 3])
  })

  it("Last-Modified가 없으면 null이다", async () => {
    const { fetch } = fakeFetch({
      [PINK_SHEET_PAGE_URL]: () => new Response(page(MONTHLY)),
      [MONTHLY]: () => new Response(new Uint8Array([1])),
    })

    expect((await downloadPinkSheet(fetch)).lastModified).toBeNull()
  })

  it("응답이 200이 아니면 상태를 담아 실패한다", async () => {
    const { fetch } = fakeFetch({
      [PINK_SHEET_PAGE_URL]: () => new Response(page(MONTHLY)),
      [MONTHLY]: () => new Response("gone", { status: 404 }),
    })

    await expect(downloadPinkSheet(fetch)).rejects.toThrow(/404/)
  })
})

describe("downloadPinkSheetIfModified", () => {
  function conditionalFetch(lastModified: string) {
    const sent: (string | null)[] = []
    const fetch = async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      if (url === PINK_SHEET_PAGE_URL) return new Response(page(MONTHLY))
      if (url !== MONTHLY) throw new Error(`unexpected ${url}`)
      const since = new Headers(init?.headers).get("if-modified-since")
      sent.push(since)
      if (since && new Date(since) >= new Date(lastModified)) {
        return new Response(null, { status: 304 })
      }
      return new Response(new Uint8Array([7]), {
        headers: { "last-modified": lastModified },
      })
    }
    return { fetch: fetch as typeof globalThis.fetch, sent }
  }

  it("파일이 그 뒤로 바뀌지 않았으면(304) 내려받지 않고 null이다", async () => {
    const { fetch, sent } = conditionalFetch("Wed, 02 Dec 2026 20:08:47 GMT")

    const file = await downloadPinkSheetIfModified(
      new Date("2026-12-02T23:59:59Z"),
      fetch
    )

    expect(file).toBeNull()
    expect(sent).toEqual(["Wed, 02 Dec 2026 23:59:59 GMT"])
  })

  it("바뀌었으면 파일을 내려받는다", async () => {
    const { fetch } = conditionalFetch("Mon, 04 Jan 2027 20:00:00 GMT")

    const file = await downloadPinkSheetIfModified(
      new Date("2026-12-02T23:59:59Z"),
      fetch
    )

    expect(file?.url).toBe(MONTHLY)
    expect([...file!.data]).toEqual([7])
  })
})
