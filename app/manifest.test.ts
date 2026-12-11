import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import manifest from "./manifest"

function pngSize(file: string) {
  const buf = readFileSync(file)
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`
}

describe("manifest", () => {
  it("홈 화면에 독립 앱으로 열리고, 선언한 아이콘 파일이 그 크기로 있다", () => {
    const m = manifest()
    expect(m.display).toBe("standalone")
    expect(m.start_url).toBe("/")
    for (const icon of m.icons ?? []) {
      expect(pngSize(path.join("public", icon.src))).toBe(icon.sizes)
    }
  })

  it("iOS 홈 화면 아이콘은 180px 정사각형이다", () => {
    expect(pngSize("app/apple-icon.png")).toBe("180x180")
  })
})
