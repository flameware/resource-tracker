// 콘텐츠 공통 규칙(가격 요인 개수, 노출, 비중 합, 멱등성)은 seed-content.test.ts가 CONTENT 전체로 본다.
import { beforeAll, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import { createTestDb, type TestDb } from "../test-db"
import { TECH_ALLOY_PGM_CONTENT } from "./content/b-grade-tech-alloy-pgm"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"

const SYMBOLS = ["Ga", "Mo", "Pd", "Rh", "Si", "W"]
const SLUGS = [
  "gallium",
  "silicon",
  "molybdenum",
  "tungsten",
  "palladium",
  "rhodium",
]

describe("기술·합금·백금족 금속 콘텐츠 초안", () => {
  it("6개 자원마다 파일이 하나씩 있다", () => {
    expect(TECH_ALLOY_PGM_CONTENT.map((c) => c.symbol).sort()).toEqual(SYMBOLS)
  })

  describe("적재", () => {
    let db: TestDb

    beforeAll(async () => {
      db = await createTestDb()
      await seedElements(db)
      await seedContent(db, TECH_ALLOY_PGM_CONTENT)
    })

    it.each(SLUGS)(
      "%s: 상세에 요약·생산국·용도·노출 3개 이상이 초안으로 보인다",
      async (slug) => {
        const resource = await getResource(slug, db)
        expect(resource?.summary).toBeTruthy()
        expect(resource?.reviewStatus).toBe("draft")
        expect(resource?.productions?.rows.length).toBeGreaterThan(0)
        expect(resource?.usages?.rows.length).toBeGreaterThan(0)
        expect(resource?.exposures.length).toBeGreaterThanOrEqual(3)
      }
    )
  })
})
