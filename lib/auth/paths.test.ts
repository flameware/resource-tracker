import { describe, expect, it } from "vitest"

import { afterLoginPath } from "./paths"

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
