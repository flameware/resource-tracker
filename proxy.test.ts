import { NextRequest } from "next/server"
import { describe, expect, it } from "vitest"

import { config, proxy } from "./proxy"

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  })
}

describe("proxy", () => {
  it("로그인하지 않으면 /admin에서 로그인 페이지로 보낸다", () => {
    const response = proxy(request("/admin"))
    expect(response.status).toBe(307)
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fadmin"
    )
  })

  it("하위 경로도 돌아올 곳을 붙여 보낸다", () => {
    const response = proxy(request("/admin/prices"))
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fadmin%2Fprices"
    )
  })

  it("세션 쿠키가 있으면 통과시킨다(검증은 페이지와 서버 액션이 한다)", () => {
    const response = proxy(
      request("/admin", "better-auth.session_token=abc.def")
    )
    expect(response.headers.get("location")).toBeNull()
    expect(response.headers.get("x-middleware-next")).toBe("1")
  })

  it("/admin 아래에서만 돈다 — 공개 페이지는 건드리지 않는다", () => {
    expect(config.matcher).toEqual(["/admin/:path*"])
  })
})
