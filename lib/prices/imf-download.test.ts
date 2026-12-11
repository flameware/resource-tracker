import { describe, expect, it } from "vitest"

import { downloadImf, IMF_FILE_URL } from "./imf"

const LAST_MODIFIED = "Fri, 02 Oct 2026 12:36:47 GMT"

/** IMF 파일 주소 하나만 흉내 낸다. 조건부 GET과 받은 헤더를 남긴다. */
function imfServer({
  lastModified = LAST_MODIFIED as string | null,
  status = 200,
} = {}) {
  const sent: Headers[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    if (String(input) !== IMF_FILE_URL) throw new Error(`unexpected ${input}`)
    const headers = new Headers(init?.headers)
    sent.push(headers)
    if (status !== 200) return new Response("denied", { status })
    const since = headers.get("if-modified-since")
    if (since && lastModified && new Date(since) >= new Date(lastModified)) {
      return new Response(null, { status: 304 })
    }
    return new Response(new Uint8Array([1, 2, 3]), {
      headers: lastModified ? { "last-modified": lastModified } : {},
    })
  }
  return { fetch: fetch as typeof globalThis.fetch, sent }
}

describe("downloadImf", () => {
  it("파일을 내려받고 Last-Modified와 그 날짜를 함께 돌려준다", async () => {
    const { fetch } = imfServer()

    const file = await downloadImf(fetch)

    expect(file.url).toBe(IMF_FILE_URL)
    expect(file.lastModified?.toISOString()).toBe("2026-10-02T12:36:47.000Z")
    expect(file.updatedOn).toBe("2026-10-02")
    expect([...file.data]).toEqual([1, 2, 3])
  })

  it("런타임 기본 User-Agent는 IMF가 403으로 막으므로 User-Agent를 붙인다", async () => {
    const { fetch, sent } = imfServer()

    await downloadImf(fetch)

    expect(sent[0]!.get("user-agent")).toMatch(/\S/)
  })

  it("Last-Modified가 없으면 날짜도 null이다", async () => {
    const { fetch } = imfServer({ lastModified: null })

    const file = await downloadImf(fetch)

    expect(file.lastModified).toBeNull()
    expect(file.updatedOn).toBeNull()
  })

  it("파일이 그 뒤로 바뀌지 않았으면(304) 내려받지 않고 null이다", async () => {
    const { fetch, sent } = imfServer()

    const file = await downloadImf(fetch, new Date("2026-10-02T23:59:59Z"))

    expect(file).toBeNull()
    expect(sent[0]!.get("if-modified-since")).toBe(
      "Fri, 02 Oct 2026 23:59:59 GMT"
    )
  })

  it("응답이 200이 아니면 상태를 담아 실패한다", async () => {
    const { fetch } = imfServer({ status: 403 })

    await expect(downloadImf(fetch)).rejects.toThrow(/403/)
  })
})
