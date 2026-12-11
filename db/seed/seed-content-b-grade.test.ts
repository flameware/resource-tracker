// 콘텐츠 공통 규칙(가격 요인 개수, 노출, 비중 합, 멱등성)은 seed-content.test.ts가 CONTENT 전체로 본다.
import { beforeAll, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import { createTestDb, type TestDb } from "../test-db"
import { BATTERY_LIGHT_METALS_CONTENT } from "./content/b-grade-battery"
import { RARE_EARTH_CONTENT } from "./content/b-grade-rare-earths"
import { TECH_ALLOY_PGM_CONTENT } from "./content/b-grade-tech-alloy-pgm"
import type { ContentSeed } from "./content/types"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"

type Group = {
  name: string
  content: readonly ContentSeed[]
  resources: Record<string, string>
}

const GROUPS: readonly Group[] = [
  {
    name: "배터리·경량 금속",
    content: BATTERY_LIGHT_METALS_CONTENT,
    resources: {
      Co: "cobalt",
      Li: "lithium",
      Mg: "magnesium",
      Mn: "manganese",
    },
  },
  {
    name: "희토류",
    content: RARE_EARTH_CONTENT,
    resources: {
      Dy: "dysprosium",
      Nd: "neodymium",
      Pr: "praseodymium",
      Tb: "terbium",
    },
  },
  {
    name: "기술·합금·백금족 금속",
    content: TECH_ALLOY_PGM_CONTENT,
    resources: {
      Ga: "gallium",
      Mo: "molybdenum",
      Pd: "palladium",
      Rh: "rhodium",
      Si: "silicon",
      W: "tungsten",
    },
  },
]

describe.each(GROUPS)("$name 콘텐츠 초안", ({ content, resources }) => {
  it("자원마다 파일이 하나씩 있다", () => {
    expect(content.map((c) => c.symbol).sort()).toEqual(
      Object.keys(resources).sort()
    )
  })

  describe("적재", () => {
    let db: TestDb

    beforeAll(async () => {
      db = await createTestDb()
      await seedElements(db)
      await seedContent(db, content)
    })

    it.each(Object.values(resources))(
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
