import { and, eq, sql } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { ELEMENT_PRICING } from "./catalog"
import { CONTENT } from "./content"
import type { ContentSeed } from "./content/types"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"
import { seedNonElements } from "./seed-non-elements"

const LS = {
  market: "KR",
  ticker: "006260",
  name: "LS",
  productType: "stock",
} as const

const FCX = {
  market: "US",
  ticker: "FCX",
  name: "Freeport-McMoRan",
  productType: "stock",
} as const

const COPPER: ContentSeed = {
  symbol: "Cu",
  summary: "전기를 잘 통해 전선과 전력망에 쓰는 금속",
  priceDrivers: ["중국 수요", "칠레·페루 광산 공급"],
  production: {
    year: 2025,
    basis: "광산 생산(구리 함량)",
    unit: "천 t",
    worldTotal: 23_000,
    countries: [
      ["CL", 5_300],
      ["CD", 3_200],
    ],
  },
  usage: { year: 2025, shares: { construction: 42, electrical: 23 } },
  exposures: [
    {
      stock: FCX,
      relation: "producer",
      intensity: "high",
      rationale: "세계 최대급 구리 광산 기업",
    },
    {
      stock: LS,
      relation: "consumer",
      intensity: "medium",
      rationale: "전선 자회사가 구리를 원재료로 쓴다",
    },
  ],
  sources: ["USGS MCS 2026 Copper"],
}

describe("seedContent", () => {
  let db: TestDb

  beforeEach(async () => {
    db = await createTestDb()
    await seedElements(db)
  })

  it("자원에 요약·가격 요인·생산국·용도 비중·노출을 초안으로 넣는다", async () => {
    await seedContent(db, [COPPER])

    const copper = await getResource("copper", db)
    expect(copper).toMatchObject({
      summary: "전기를 잘 통해 전선과 전력망에 쓰는 금속",
      priceDrivers: "중국 수요\n칠레·페루 광산 공급",
      reviewStatus: "draft",
    })

    const productions = await db.query.productions.findMany({
      columns: { countryCode: true, share: true, year: true },
      orderBy: (p, { desc }) => desc(p.share),
    })
    expect(productions).toEqual([
      { countryCode: "CL", share: 23, year: 2025 },
      { countryCode: "CD", share: 13.9, year: 2025 },
    ])

    const usages = await db.query.usages.findMany({
      columns: { share: true, year: true },
    })
    expect(usages.map((u) => u.share).sort()).toEqual([23, 42])

    const exposures = await db.query.exposures.findMany({
      columns: { relation: true, intensity: true, reviewStatus: true },
    })
    expect(exposures).toHaveLength(2)
    expect(exposures.every((e) => e.reviewStatus === "draft")).toBe(true)
  })
  async function snapshot() {
    const [resources, productions, usages, industries, stocks, exposures] =
      await Promise.all([
        db.query.resources.findMany({
          columns: {
            slug: true,
            summary: true,
            priceDrivers: true,
            reviewStatus: true,
          },
          orderBy: (r, { asc }) => asc(r.id),
        }),
        db.query.productions.findMany({
          orderBy: (p, { asc }) => [asc(p.resourceId), asc(p.countryCode)],
        }),
        db.query.usages.findMany({
          orderBy: (u, { asc }) => [asc(u.resourceId), asc(u.industryId)],
        }),
        db.query.industries.findMany({ orderBy: (i, { asc }) => asc(i.id) }),
        db.query.stocks.findMany({
          columns: { createdAt: false },
          orderBy: (s, { asc }) => asc(s.id),
        }),
        db.query.exposures.findMany({
          columns: { createdAt: false, updatedAt: false },
          orderBy: (e, { asc }) => [
            asc(e.resourceId),
            asc(e.stockId),
            asc(e.relation),
          ],
        }),
      ])
    return { resources, productions, usages, industries, stocks, exposures }
  }

  it("두 번 돌려도 결과가 같다", async () => {
    const first = await seedContent(db, [COPPER])
    const before = await snapshot()
    const second = await seedContent(db, [COPPER])
    expect(second).toEqual(first)
    expect(await snapshot()).toEqual(before)
  })

  it("기호가 없는 비원소 자원은 slug로 찾아 넣는다", async () => {
    await seedNonElements(db)
    await seedContent(db, [
      {
        slug: "coal",
        summary: "발전과 제철에 쓰는 화석연료",
        priceDrivers: COPPER.priceDrivers,
        production: COPPER.production,
        usage: { year: 2024, shares: { construction: 10 } },
        exposures: COPPER.exposures,
        sources: COPPER.sources,
      },
    ])

    const coal = await getResource("coal", db)
    expect(coal?.summary).toBe("발전과 제철에 쓰는 화석연료")
    expect(await db.query.exposures.findMany()).toHaveLength(2)
  })

  it("검수 완료된 자원 콘텐츠는 덮어쓰지 않는다", async () => {
    await seedContent(db, [COPPER])
    await db
      .update(schema.resources)
      .set({ summary: "관리자가 고친 요약", reviewStatus: "reviewed" })
      .where(eq(schema.resources.symbol, "Cu"))
    const productionsBefore = await db.query.productions.findMany()

    await seedContent(db, [
      {
        ...COPPER,
        summary: "새 초안",
        production: { ...COPPER.production, year: 2026 },
      },
    ])

    const copper = await getResource("copper", db)
    expect(copper?.summary).toBe("관리자가 고친 요약")
    expect(copper?.priceDrivers).toBe("중국 수요\n칠레·페루 광산 공급")
    expect(await db.query.productions.findMany()).toEqual(productionsBefore)
  })

  it("초안 노출만 갱신하고, 검수 완료 노출은 보존한다", async () => {
    await seedContent(db, [COPPER])
    const [fcx] = await db
      .select({ id: schema.stocks.id })
      .from(schema.stocks)
      .where(eq(schema.stocks.ticker, "FCX"))
    await db
      .update(schema.exposures)
      .set({ rationale: "관리자가 확인한 근거", reviewStatus: "reviewed" })
      .where(eq(schema.exposures.stockId, fcx!.id))

    await seedContent(db, [
      {
        ...COPPER,
        exposures: COPPER.exposures.map((e) => ({
          ...e,
          intensity: "low" as const,
          rationale: `${e.rationale} (수정)`,
        })),
      },
    ])

    const rows = await db
      .select({
        ticker: schema.stocks.ticker,
        intensity: schema.exposures.intensity,
        rationale: schema.exposures.rationale,
      })
      .from(schema.exposures)
      .innerJoin(schema.stocks, eq(schema.stocks.id, schema.exposures.stockId))
      .orderBy(schema.stocks.ticker)
    expect(rows).toEqual([
      {
        ticker: "006260",
        intensity: "low",
        rationale: "전선 자회사가 구리를 원재료로 쓴다 (수정)",
      },
      { ticker: "FCX", intensity: "high", rationale: "관리자가 확인한 근거" },
    ])
  })

  it("시드에 없는 노출은 초안이어도 지우지 않는다", async () => {
    await seedContent(db, [COPPER])
    await seedContent(db, [{ ...COPPER, exposures: [] }])
    const left = await db.query.exposures.findMany()
    expect(left).toHaveLength(2)
  })

  it("이미 있는 종목은 (시장, 티커)로 찾고 이름을 덮어쓰지 않는다", async () => {
    await db
      .insert(schema.stocks)
      .values({ ...FCX, name: "관리자가 고친 이름" })
    await seedContent(db, [COPPER])
    const fcx = await db
      .select()
      .from(schema.stocks)
      .where(
        and(eq(schema.stocks.market, "US"), eq(schema.stocks.ticker, "FCX"))
      )
    expect(fcx).toHaveLength(1)
    expect(fcx[0]?.name).toBe("관리자가 고친 이름")
    expect(await db.query.exposures.findMany()).toHaveLength(2)
  })

  it("이미 있는 산업은 slug로 찾고 이름·설명을 덮어쓰지 않는다", async () => {
    await db.insert(schema.industries).values({
      slug: "construction",
      nameKo: "관리자 건설",
      description: "메모",
    })
    await seedContent(db, [COPPER])
    const [construction] = await db
      .select()
      .from(schema.industries)
      .where(eq(schema.industries.slug, "construction"))
    expect(construction).toMatchObject({
      nameKo: "관리자 건설",
      description: "메모",
    })
    expect(await db.query.usages.findMany()).toHaveLength(2)
  })
})

describe("A등급 콘텐츠 초안", () => {
  const ELEMENTS = [
    "Ag",
    "Al",
    "Au",
    "Co",
    "Cu",
    "Fe",
    "Ga",
    "Ge",
    "In",
    "K",
    "Li",
    "Mg",
    "Mn",
    "Mo",
    "Nb",
    "Nd",
    "Ni",
    "P",
    "Pb",
    "Pd",
    "Pr",
    "Pt",
    "Rh",
    "Sb",
    "Si",
    "Sn",
    "U",
    "W",
    "Zn",
  ]
  const ENERGY_WOOD_FERTILIZER = [
    "coal",
    "crude-oil",
    "dap",
    "natural-gas",
    "timber",
    "urea",
  ]
  const label = (c: ContentSeed) => c.symbol ?? c.slug

  it("A등급 원소 콘텐츠 파일은 정확히 29개 자원에 하나씩 있다", () => {
    const symbols = CONTENT.flatMap((c) => (c.symbol ? [c.symbol] : []))
    const aGrade = symbols.filter((s) => ELEMENT_PRICING[s]?.grade === "A")
    expect(aGrade.sort()).toEqual(ELEMENTS)
    expect(new Set(symbols).size).toBe(symbols.length)
  })

  it("에너지·목재·비료 6개 자원마다 파일이 하나씩 있다", () => {
    const slugs = CONTENT.flatMap((c) => (c.slug ? [c.slug] : []))
    expect(slugs).toEqual(expect.arrayContaining(ENERGY_WOOD_FERTILIZER))
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it.each(CONTENT.map((c) => [label(c), c] as const))(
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
      expect(Object.keys(c.usage.shares)).not.toContain("other")
      const used = Object.values(c.usage.shares).reduce((s, v) => s + v, 0)
      expect(used).toBeLessThanOrEqual(100)
    }
  )

  it("적재하면 콘텐츠가 있는 자원이 모두 요약과 노출 3개 이상을 갖고, 두 번 돌려도 같다", async () => {
    const db = await createTestDb()
    await seedElements(db)
    await seedNonElements(db)
    const first = await seedContent(db)

    const loaded = async () =>
      (
        await db.execute<{
          key: string
          summary: string | null
          n: number
        }>(sql`
          select coalesce(r.symbol, r.slug) as key, r.summary,
                 count(e.stock_id)::int as n
          from resources r left join exposures e on e.resource_id = r.id
          where r.summary is not null group by r.id order by key
        `)
      ).rows
    const before = await loaded()
    expect(before.map((r) => r.key).sort()).toEqual(CONTENT.map(label).sort())
    for (const r of before) expect(r.n).toBeGreaterThanOrEqual(3)

    expect(await seedContent(db)).toEqual(first)
    expect(await loaded()).toEqual(before)
  })
})
