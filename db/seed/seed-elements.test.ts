import { eq, sql } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { MIN_MONTHLY_IMPORT_KG } from "@/lib/prices/customs-kr"

import * as schema from "../schema"
import { createTestDb, type TestDb } from "../test-db"
import { CATEGORIES, ELEMENT_CATEGORIES, ELEMENT_PRICING } from "./catalog"
import { ELEMENTS } from "./elements"
import { seedElements } from "./seed-elements"

describe("원소 데이터", () => {
  it("원자번호 1–118이 빠짐없이 순서대로 있다", () => {
    expect(ELEMENTS.map((e) => e.atomicNumber)).toEqual(
      Array.from({ length: 118 }, (_, i) => i + 1)
    )
  })

  it("기호와 이름이 겹치지 않는다", () => {
    for (const key of ["symbol", "nameEn", "nameKo"] as const) {
      expect(new Set(ELEMENTS.map((e) => e[key])).size).toBe(118)
    }
  })

  it("모든 원소가 카테고리를 갖고, 카테고리 이름은 정의된 것뿐이다", () => {
    const known = new Set<string>(CATEGORIES.map((c) => c.slug))
    const symbols = new Set(ELEMENTS.map((e) => e.symbol))
    expect(new Set(Object.keys(ELEMENT_CATEGORIES))).toEqual(symbols)
    for (const slugs of Object.values(ELEMENT_CATEGORIES)) {
      expect(slugs.length).toBeGreaterThan(0)
      for (const slug of slugs) expect(known.has(slug)).toBe(true)
    }
  })

  it("등급·가격 지표는 실제 원소에만 붙는다", () => {
    const symbols = new Set(ELEMENTS.map((e) => e.symbol))
    for (const symbol of Object.keys(ELEMENT_PRICING)) {
      expect(symbols.has(symbol)).toBe(true)
    }
  })
})

describe("seedElements", () => {
  let db: TestDb

  beforeEach(async () => {
    db = await createTestDb()
  })

  it("두 번 돌려도 원소 118행, 카테고리 연결 수가 그대로다", async () => {
    const first = await seedElements(db)
    const second = await seedElements(db)
    expect(first).toEqual(second)
    expect(await db.$count(schema.resources)).toBe(118)
    expect(await db.$count(schema.resourceCategories)).toBe(first.links)
  })

  it("모든 원소가 주 카테고리를 정확히 하나 갖는다", async () => {
    await seedElements(db)
    const rows = await db.execute<{ n: number }>(sql`
      select count(*)::int as n from resources r
      where (select count(*) from resource_categories rc
             where rc.resource_id = r.id and rc.is_primary) <> 1
    `)
    expect(rows.rows[0]?.n).toBe(0)
  })

  it("A등급 자원과 대리 가격이 시드대로 들어간다", async () => {
    await seedElements(db)
    const graded = await db
      .select({
        symbol: schema.resources.symbol,
        grade: schema.resources.grade,
      })
      .from(schema.resources)
      .where(eq(schema.resources.grade, "A"))
    expect(graded.map((r) => r.symbol).sort()).toEqual([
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
    ])

    const [iron] = await db
      .select()
      .from(schema.resources)
      .where(eq(schema.resources.symbol, "Fe"))
    expect(iron?.proxyLabel).toBe("철광석(Fe 62%)")
    expect(iron?.kgPerUnit).toBeNull()
    expect(iron?.gridRow).toBe(4)
    expect(iron?.gridCol).toBe(8)
  })

  it("우라늄을 뺀 A등급 원소 12개는 Pink Sheet 열에 연결된다", async () => {
    await seedElements(db)
    const linked = await db
      .select({
        symbol: schema.resources.symbol,
        series: schema.resources.priceSeries,
      })
      .from(schema.resources)
      .where(eq(schema.resources.priceSource, "pink_sheet"))
    expect(Object.fromEntries(linked.map((r) => [r.symbol, r.series]))).toEqual(
      {
        Al: "Aluminum",
        Cu: "Copper",
        Pb: "Lead",
        Sn: "Tin",
        Ni: "Nickel",
        Zn: "Zinc",
        Au: "Gold",
        Ag: "Silver",
        Pt: "Platinum",
        Fe: "Iron ore, cfr spot",
        K: "Potassium chloride **",
        P: "Phosphate rock",
      }
    )
  })

  it("코발트·팔라듐·몰리브덴은 IMF 코드에, 리튬·망간·규소는 IMF 설명에 연결되고, 몰리브덴은 톤 값을 1,000으로 나눈 kg 단위 대리 가격이다", async () => {
    await seedElements(db)
    const rows = await db
      .select({
        symbol: schema.resources.symbol,
        series: schema.resources.priceSeries,
        divisor: schema.resources.priceDivisor,
        benchmarkLabel: schema.resources.benchmarkLabel,
        proxyLabel: schema.resources.proxyLabel,
        tradeUnit: schema.resources.tradeUnit,
        kgPerUnit: schema.resources.kgPerUnit,
      })
      .from(schema.resources)
      .where(eq(schema.resources.priceSource, "imf"))
    expect(
      Object.fromEntries(rows.map(({ symbol, ...r }) => [symbol, r]))
    ).toEqual({
      Co: {
        series: "PCOBA",
        divisor: null,
        benchmarkLabel: "LME 현물",
        proxyLabel: null,
        tradeUnit: "mt",
        kgPerUnit: 1000,
      },
      Pd: {
        series: "PPALLA",
        divisor: null,
        benchmarkLabel: "LME 현물",
        proxyLabel: null,
        tradeUnit: "troy oz",
        kgPerUnit: 0.0311034768,
      },
      Mo: {
        series: "PLMMODY",
        divisor: 1000,
        benchmarkLabel: "LME 배소 정광",
        proxyLabel: "배소 몰리브덴 정광(Mo 57–63%)",
        tradeUnit: "kg",
        kgPerUnit: null,
      },
      Li: {
        series: "Lithium Metal =99%, Battery Grade",
        divisor: null,
        benchmarkLabel: "리튬 금속(배터리급)",
        proxyLabel: null,
        tradeUnit: "mt",
        kgPerUnit: 1000,
      },
      Mn: {
        series: "Manganese Electro CIF NWE (US$/MT)",
        divisor: null,
        benchmarkLabel: "전해 망간 금속 북서유럽 도착가",
        proxyLabel: null,
        tradeUnit: "mt",
        kgPerUnit: 1000,
      },
      Si: {
        series: "Silicon Lumps CIF NWE (US$/MT)",
        divisor: null,
        benchmarkLabel: "규소 금속 북서유럽 도착가",
        proxyLabel: null,
        tradeUnit: "mt",
        kgPerUnit: 1000,
      },
    })
  })

  it("관세청 수입 단가 자원은 HS 코드에 연결되고, 로듐은 kg 값을 troy oz 단가로 바꾸며, 자석 단가는 네오디뮴·프라세오디뮴이 함께 쓴다", async () => {
    await seedElements(db)
    const rows = await db
      .select({
        symbol: schema.resources.symbol,
        grade: schema.resources.grade,
        series: schema.resources.priceSeries,
        divisor: schema.resources.priceDivisor,
        benchmarkLabel: schema.resources.benchmarkLabel,
        proxyLabel: schema.resources.proxyLabel,
        tradeUnit: schema.resources.tradeUnit,
        kgPerUnit: schema.resources.kgPerUnit,
      })
      .from(schema.resources)
      .where(eq(schema.resources.priceSource, "customs_kr"))
    const metal = (series: string, name: string) => ({
      grade: "A",
      series,
      divisor: null,
      benchmarkLabel: `한국 ${name} 수입 단가(CIF)`,
      proxyLabel: null,
      tradeUnit: "kg",
      kgPerUnit: 1,
    })
    const magnet = {
      grade: "A",
      series: "8505119000",
      divisor: null,
      benchmarkLabel: "한국 영구자석 수입 단가(CIF)",
      proxyLabel: "금속 영구자석(네오디뮴 자석)",
      tradeUnit: "kg",
      kgPerUnit: null,
    }
    expect(
      Object.fromEntries(rows.map(({ symbol, ...r }) => [symbol, r]))
    ).toEqual({
      Ga: metal("8112923000", "갈륨"),
      Mg: metal("8104110000", "마그네슘"),
      In: metal("8112925000", "인듐"),
      Sb: metal("8110100000", "안티몬"),
      Nb: metal("8112926000", "니오븀"),
      Ge: metal("8112921000", "게르마늄"),
      Rh: {
        grade: "A",
        series: "7110310000",
        // 1 troy oz = 0.0311034768 kg → kg당 값을 32.1507…로 나눈다.
        divisor: expect.closeTo(32.1507466, 6),
        benchmarkLabel: "한국 로듐 수입 단가(CIF)",
        proxyLabel: null,
        tradeUnit: "troy oz",
        kgPerUnit: 0.0311034768,
      },
      W: {
        grade: "A",
        series: "2841800000",
        divisor: null,
        benchmarkLabel: "한국 텅스텐산염 수입 단가(CIF)",
        proxyLabel: "텅스텐산염(APT)",
        tradeUnit: "kg",
        kgPerUnit: null,
      },
      Nd: magnet,
      Pr: magnet,
    })
  })

  it("관세청에 연결된 HS 코드마다 수입량 기준선이 있다", () => {
    const series = Object.values(ELEMENT_PRICING).flatMap((p) =>
      p.priceSource === "customs_kr" ? [p.priceSeries!] : []
    )
    for (const hs of series) {
      expect(MIN_MONTHLY_IMPORT_KG[hs], hs).toBeGreaterThan(0)
    }
  })

  it("우라늄은 FRED PURANUSDM에 연결되고 파운드 단위 대리 가격이다", async () => {
    await seedElements(db)
    const [uranium] = await db
      .select()
      .from(schema.resources)
      .where(eq(schema.resources.symbol, "U"))
    expect(uranium).toMatchObject({
      priceSource: "fred",
      priceSeries: "PURANUSDM",
      tradeUnit: "lb",
      proxyLabel: "우라늄 정광(U3O8)",
      kgPerUnit: null,
    })
  })

  it("B등급 자원은 모두 가격 지표와 거래 단위를 갖고, 화합물·광석 가격은 대리 가격이다", async () => {
    await seedElements(db)
    const rows = await db
      .select({
        symbol: schema.resources.symbol,
        benchmarkLabel: schema.resources.benchmarkLabel,
        proxyLabel: schema.resources.proxyLabel,
        tradeUnit: schema.resources.tradeUnit,
        kgPerUnit: schema.resources.kgPerUnit,
      })
      .from(schema.resources)
      .where(eq(schema.resources.grade, "B"))
    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(row.benchmarkLabel, row.symbol!).toBeTruthy()
      expect(row.tradeUnit, row.symbol!).toBeTruthy()
    }

    const bySymbol = Object.fromEntries(rows.map((r) => [r.symbol, r]))
    const proxies = rows
      .filter((r) => r.proxyLabel)
      .map((r) => r.symbol)
      .sort()
    expect(proxies).toEqual(["Dy", "Tb"])
    expect(bySymbol.Tb).toMatchObject({ tradeUnit: "kg", kgPerUnit: null })
  })

  it("다시 돌려도 관리자가 쓴 공부 콘텐츠는 지우지 않는다", async () => {
    await seedElements(db)
    await db
      .update(schema.resources)
      .set({
        summary: "전기 전도성이 높아 전선에 쓴다",
        reviewStatus: "reviewed",
      })
      .where(eq(schema.resources.symbol, "Cu"))

    await seedElements(db)

    const [copper] = await db
      .select()
      .from(schema.resources)
      .where(eq(schema.resources.symbol, "Cu"))
    expect(copper?.summary).toBe("전기 전도성이 높아 전선에 쓴다")
    expect(copper?.reviewStatus).toBe("reviewed")
  })
})
