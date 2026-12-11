import { describe, expect, it } from "vitest"

import { fetchResourceAdminState } from "./resource-admin"

function fakeFetch(response: Response) {
  const urls: string[] = []
  const fetcher = async (input: string | URL | Request) => {
    urls.push(String(input))
    return response
  }
  return { fetcher, urls }
}

describe("fetchResourceAdminState", () => {
  it("관리자면 그 자원의 관리자 전용 상태를 받는다", async () => {
    const { fetcher, urls } = fakeFetch(Response.json({ watched: true }))

    expect(await fetchResourceAdminState("copper", fetcher)).toEqual({
      watched: true,
    })
    expect(urls).toEqual(["/api/resources/copper/admin"])
  })

  it.each([401, 404, 500])("응답이 %i이면 null", async (status) => {
    const { fetcher } = fakeFetch(new Response(null, { status }))
    expect(await fetchResourceAdminState("copper", fetcher)).toBeNull()
  })

  it("네트워크 오류도 null", async () => {
    const fetcher = async () => {
      throw new TypeError("offline")
    }
    expect(await fetchResourceAdminState("copper", fetcher)).toBeNull()
  })
})
