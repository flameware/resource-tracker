import { describe, expect, it } from "vitest"

import { afterLoginPath, isPublicPath } from "./paths"

describe("afterLoginPath", () => {
  it("/admin 아래 경로면 그리로 돌아간다", () => {
    expect(afterLoginPath("/admin/prices")).toBe("/admin/prices")
    expect(afterLoginPath("/admin")).toBe("/admin")
  })

  it("그 밖의 값은 /admin으로 바꾼다", () => {
    expect(afterLoginPath(undefined)).toBe("/admin")
    expect(afterLoginPath("https://evil.example")).toBe("/admin")
    expect(afterLoginPath("//evil.example/admin")).toBe("/admin")
    expect(afterLoginPath("/administrator")).toBe("/admin")
    expect(afterLoginPath("/admin/../resources/copper")).toBe("/admin")
  })
})

describe("isPublicPath", () => {
  it("관리 화면과 로그인 화면은 공개 화면이 아니다", () => {
    expect(isPublicPath("/admin")).toBe(false)
    expect(isPublicPath("/admin/prices")).toBe(false)
    expect(isPublicPath("/login")).toBe(false)
  })

  it("홈, 자원 상세, 종목 화면은 공개 화면이다", () => {
    expect(isPublicPath("/")).toBe(true)
    expect(isPublicPath("/resources/copper")).toBe(true)
    expect(isPublicPath("/stocks/US/FCX")).toBe(true)
    expect(isPublicPath("/administrator")).toBe(true)
  })
})
