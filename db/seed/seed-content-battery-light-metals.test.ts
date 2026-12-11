// 콘텐츠 공통 규칙(가격 요인 개수, 노출, 비중 합, 멱등성)은 seed-content.test.ts가 CONTENT 전체로 본다.
import { beforeAll, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import { createTestDb, type TestDb } from "../test-db"
import { BATTERY_LIGHT_METALS_CONTENT } from "./content/b-grade-battery"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"

const SLUGS = ["cobalt", "lithium", "magnesium", "manganese"]

describe("배터리·경량 금속 콘텐츠 초안", () => {
  it("리튬·코발트·망간·마그네슘마다 파일이 하나씩 있다", () => {
    expect(BATTERY_LIGHT_METALS_CONTENT.map((c) => c.symbol).sort()).toEqual([
      "Co",
      "Li",
      "Mg",
      "Mn",
    ])
  })

  describe("적재", () => {
    let db: TestDb

    beforeAll(async () => {
      db = await createTestDb()
      await seedElements(db)
      await seedContent(db, BATTERY_LIGHT_METALS_CONTENT)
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
