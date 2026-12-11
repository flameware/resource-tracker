import { beforeAll, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import { createTestDb, type TestDb } from "../test-db"
import { GRAIN_SOFT_CONTENT } from "./content/grain-soft"
import type { ContentSeed } from "./content/types"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"
import { seedNonElements } from "./seed-non-elements"

const WHEAT: ContentSeed = {
  slug: "wheat",
  summary: "빵·면의 원료가 되는 곡물",
  priceDrivers: ["흑해 수출", "북반구 작황"],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생산",
    unit: "천 t",
    worldTotal: 800,
    countries: [["CN", 140]],
  },
  usage: { year: 2024, shares: { feed: 20 } },
  exposures: [
    {
      stock: {
        market: "US",
        ticker: "WEAT",
        name: "Teucrium Wheat Fund",
        productType: "etf",
      },
      relation: "tracker",
      intensity: "high",
      rationale: "밀 선물을 보유한다",
    },
  ],
  sources: ["USDA PSD"],
}

async function seededDb() {
  const db = await createTestDb()
  await seedElements(db)
  await seedNonElements(db)
  return db
}

describe("비원소 자원 콘텐츠", () => {
  it("원소 기호가 없는 자원은 slug로 찾아 콘텐츠를 넣는다", async () => {
    const db = await seededDb()
    await seedContent(db, [WHEAT])

    const wheat = await getResource("wheat", db)
    expect(wheat).toMatchObject({
      summary: "빵·면의 원료가 되는 곡물",
      priceDrivers: "흑해 수출\n북반구 작황",
      reviewStatus: "draft",
    })
    expect(await db.query.productions.findMany()).toEqual([
      expect.objectContaining({ countryCode: "CN", share: 17.5, year: 2024 }),
    ])
    expect(await db.query.exposures.findMany()).toHaveLength(1)
  })
})

describe("곡물·소프트 콘텐츠 초안", () => {
  const SLUGS = [
    "cocoa",
    "coffee",
    "corn",
    "cotton",
    "rice",
    "rubber",
    "soybeans",
    "sugar",
    "wheat",
  ]

  it("곡물·소프트 9개 자원마다 파일이 하나씩 있다", () => {
    expect(GRAIN_SOFT_CONTENT.map((c) => c.slug).sort()).toEqual(SLUGS)
  })

  it.each(GRAIN_SOFT_CONTENT.map((c) => [c.slug, c] as const))(
    "%s: 가격 요인 3~5개, 출처, 한·미 종목이 섞인 노출 3개 이상과 근거 메모",
    (_, c) => {
      expect(c.summary.trim()).not.toBe("")
      expect(c.priceDrivers.length).toBeGreaterThanOrEqual(3)
      expect(c.priceDrivers.length).toBeLessThanOrEqual(5)
      expect(c.sources.length).toBeGreaterThan(0)
      expect(c.exposures.length).toBeGreaterThanOrEqual(3)
      expect(new Set(c.exposures.map((e) => e.stock.market))).toEqual(
        new Set(["KR", "US"])
      )
      for (const e of c.exposures) expect(e.rationale.trim()).not.toBe("")
      const produced = c.production.countries.reduce((s, [, t]) => s + t, 0)
      expect(produced).toBeLessThanOrEqual(c.production.worldTotal)
      expect(Object.keys(c.usage.shares).length).toBeGreaterThan(0)
      const used = Object.values(c.usage.shares).reduce((s, v) => s + v, 0)
      expect(used).toBeLessThanOrEqual(100)
    }
  )

  describe("적재", () => {
    let db: TestDb

    beforeAll(async () => {
      db = await seededDb()
      await seedContent(db, GRAIN_SOFT_CONTENT)
    })

    it.each(SLUGS)("%s: 요약과 노출 3개 이상을 갖는다", async (slug) => {
      const resource = await getResource(slug, db)
      expect(resource?.summary).toBeTruthy()
      expect(resource?.reviewStatus).toBe("draft")
      expect(resource?.productions?.rows.length).toBeGreaterThan(0)
      expect(resource?.usages?.rows.length).toBeGreaterThan(0)
      expect(resource?.exposures.length).toBeGreaterThanOrEqual(3)
    })

    it("두 번 돌려도 결과가 같다", async () => {
      const snapshot = async () => ({
        productions: await db.query.productions.findMany({
          orderBy: (p, { asc }) => [asc(p.resourceId), asc(p.countryCode)],
        }),
        usages: await db.query.usages.findMany({
          orderBy: (u, { asc }) => [asc(u.resourceId), asc(u.industryId)],
        }),
        exposures: await db.query.exposures.findMany({
          columns: { createdAt: false, updatedAt: false },
          orderBy: (e, { asc }) => [
            asc(e.resourceId),
            asc(e.stockId),
            asc(e.relation),
          ],
        }),
      })
      const before = await snapshot()
      await seedContent(db, GRAIN_SOFT_CONTENT)
      expect(await snapshot()).toEqual(before)
    })
  })
})
