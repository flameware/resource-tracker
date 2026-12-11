import { describe, expect, it } from "vitest"

import { formatKst } from "./format"

describe("formatKst", () => {
  it("한국 시각으로 연월일 시분을 쓴다", () => {
    expect(formatKst(new Date("2026-12-08T21:00:05Z"))).toBe(
      "2026-12-09 06:00 KST"
    )
  })
})
