import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { eq } from "drizzle-orm"

import { applyPrices } from "@/db/prices/apply-prices"
import { getPriceHistory } from "@/db/queries/prices"
import { getResource, listResourceSlugs } from "@/db/queries/resources"
import * as schema from "@/db/schema"
import { annualPriceSource } from "@/db/seed/seed-b-grade-prices"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"

import { ResourceAdminProvider } from "./resource-admin"
import { ResourceDetailView } from "./resource-detail"

let db: TestDb

beforeAll(async () => {
  db = await createTestDb()
  await seedElements(db)
  const ids = await db
    .select({ id: schema.resources.id, symbol: schema.resources.symbol })
    .from(schema.resources)
    .where(eq(schema.resources.grade, "A"))
  const id = (symbol: string) => ids.find((r) => r.symbol === symbol)!.id
  await applyPrices(
    [
      { resourceId: id("Cu"), month: "2021-11-01", value: 9765 },
      { resourceId: id("Cu"), month: "2025-11-01", value: 10810 },
      { resourceId: id("Cu"), month: "2026-10-01", value: 14508 },
      { resourceId: id("Cu"), month: "2026-11-01", value: 13109 },
      { resourceId: id("Fe"), month: "2026-10-01", value: 90.8 },
      { resourceId: id("Fe"), month: "2026-11-01", value: 90.6 },
    ],
    { source: "pink_sheet", holdLargeMoves: false },
    db
  )
  const [cobalt] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, "Co"))
  await applyPrices(
    [{ resourceId: cobalt!.id, month: "2025-12-01", value: 16 }],
    { source: annualPriceSource(2025), holdLargeMoves: false },
    db
  )
  const [gallium] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, "Ga"))
  await applyPrices(
    [{ resourceId: gallium!.id, month: "2026-10-01", value: 1083.5 }],
    { source: "customs_kr", holdLargeMoves: false },
    db
  )
  await seedCopperStudy(id("Cu"))
})

async function seedCopperStudy(copper: number) {
  await db
    .update(schema.resources)
    .set({
      summary: "전기를 잘 통해 전선과 모터에 쓰는 산업금속이다.",
      priceDrivers: "중국 건설·전력망 투자\n칠레·페루 광산 공급 차질\n",
    })
    .where(eq(schema.resources.id, copper))
  await db.insert(schema.productions).values([
    { resourceId: copper, countryCode: "PE", share: 10, year: 2024 },
    { resourceId: copper, countryCode: "CL", share: 24, year: 2024 },
    { resourceId: copper, countryCode: "CD", share: 14.5, year: 2024 },
    // 오래된 연도는 보이지 않는다.
    { resourceId: copper, countryCode: "US", share: 40, year: 2020 },
  ])
  const [wire, building] = await db
    .insert(schema.industries)
    .values([
      { slug: "wire", nameKo: "전선", description: "전력·통신 케이블" },
      { slug: "building", nameKo: "건설" },
    ])
    .returning({ id: schema.industries.id })
  await db.insert(schema.usages).values([
    { resourceId: copper, industryId: wire!.id, share: 30, year: 2023 },
    { resourceId: copper, industryId: building!.id, share: 45, year: 2023 },
  ])
  const stocks = await db
    .insert(schema.stocks)
    .values([
      { market: "KR", ticker: "103140", name: "풍산", productType: "stock" },
      {
        market: "KR",
        ticker: "001440",
        name: "대한전선",
        productType: "stock",
      },
      {
        market: "US",
        ticker: "FCX",
        name: "Freeport-McMoRan",
        productType: "stock",
      },
      {
        market: "US",
        ticker: "CPER",
        name: "United States Copper Index Fund",
        productType: "etf",
      },
    ])
    .returning({ id: schema.stocks.id, ticker: schema.stocks.ticker })
  const stock = (ticker: string) => stocks.find((s) => s.ticker === ticker)!.id
  await db.insert(schema.exposures).values([
    {
      resourceId: copper,
      stockId: stock("103140"),
      relation: "consumer",
      intensity: "high",
      rationale: "신동 제품의 원재료가 전기동이다",
      reviewStatus: "reviewed",
    },
    {
      resourceId: copper,
      stockId: stock("001440"),
      relation: "consumer",
      intensity: "medium",
      rationale: "전선 원가의 대부분이 구리다",
    },
    {
      resourceId: copper,
      stockId: stock("FCX"),
      relation: "producer",
      intensity: "high",
      rationale: "세계 최대급 구리 광산 기업",
      reviewStatus: "reviewed",
    },
    {
      resourceId: copper,
      stockId: stock("CPER"),
      relation: "tracker",
      intensity: "high",
      rationale: "구리 선물 지수를 추종한다",
      reviewStatus: "reviewed",
    },
  ])
}

async function render(slug: string) {
  const resource = await getResource(slug, db)
  if (!resource) throw new Error(`no resource ${slug}`)
  const prices = await getPriceHistory(slug, db)
  return renderToStaticMarkup(
    <ResourceDetailView resource={resource} prices={prices} />
  )
}

const text = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")

describe("자원 상세", () => {
  it("모든 자원의 slug를 정적 생성 대상으로 낸다", async () => {
    const slugs = await listResourceSlugs(db)
    expect(slugs).toHaveLength(118)
    expect(slugs).toContain("copper")
  })

  it("없는 slug는 null이다", async () => {
    expect(await getResource("unobtainium", db)).toBeNull()
  })

  it("A등급은 기본 정보와 가격·공부·연관 산업·연관 종목 섹션을 갖는다", async () => {
    const html = await render("copper")
    expect(html).toContain("구리")
    expect(html).toContain("원자번호 29")
    expect(html).toContain("A등급")
    expect(html).toContain("LME 현물 ($/mt)")
    for (const title of ["가격", "공부", "연관 산업", "연관 종목"]) {
      expect(html).toContain(`>${title}<`)
    }
    expect(html).not.toContain("투자 대상이 아닌 이유")
    expect(html).toContain("데이터 기준일")
  })

  it("정적으로 만든 화면에는 관심 자원 버튼과 자원 메모가 없다", async () => {
    const resource = (await getResource("copper", db))!
    const html = renderToStaticMarkup(
      <ResourceAdminProvider slug="copper">
        <ResourceDetailView
          resource={resource}
          prices={await getPriceHistory("copper", db)}
        />
      </ResourceAdminProvider>
    )
    expect(html).not.toContain("관심 자원")
    expect(html).not.toContain("aria-pressed")
    expect(html).not.toContain("자원 메모")
  })

  it("주 카테고리를 먼저, 굵게 보여준다", async () => {
    const html = await render("nickel")
    expect(html).toContain("<strong>산업금속</strong>")
    expect(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")).toContain(
      "산업금속, 배터리 금속"
    )
  })

  it("대리 가격 자원은 무엇의 가격인지 밝힌다", async () => {
    const html = await render("iron")
    expect(html).toContain("순수 철이 아니라 철광석(Fe 62%)의 가격입니다")
  })

  it("C등급은 가격 대신 투자 대상이 아닌 이유 자리를 둔다", async () => {
    const html = await render("francium")
    expect(html).toContain("투자 대상이 아닌 이유")
    expect(html).not.toContain(">가격<")
    expect(html).not.toContain("연관 종목")
  })

  it("가격 섹션은 변동률 세 개를 톤당·kg당 가격보다 앞에 둔다", async () => {
    const page = text(await render("copper"))

    expect(page).toContain("1개월 −9.6%")
    expect(page).toContain("1년 +21.3%")
    expect(page).toContain("5년 +34.2%")
    expect(page).toContain("$13,109 /mt")
    expect(page).toContain("$13.11 /kg")
    expect(page.indexOf("5년 +34.2%")).toBeLessThan(page.indexOf("$13,109"))
  })

  it("기준일과 출처를 밝힌다", async () => {
    const page = text(await render("copper"))

    expect(page).toContain("2026년 11월")
    expect(page).toContain("World Bank Commodity Price Data (The Pink Sheet)")
    expect(page).toContain("CC BY 4.0")
    expect(page).not.toContain("아직 없음")
  })

  it("월 가격은 월평균, 연평균으로 넣은 가격은 연평균이라고 밝힌다", async () => {
    const monthly = text(await render("copper"))
    expect(monthly).toContain("기준 2026년 11월 월평균")
    expect(monthly).toContain("월평균 가격")

    const annual = text(await render("cobalt"))
    expect(annual).toContain("기준 2025년 12월 연평균")
    expect(annual).toContain("연평균 가격")
    expect(annual).not.toContain("월평균")
  })

  it("관세청 수입 단가는 3개월 합계 수입 단가라고 밝힌다", async () => {
    const page = text(await render("gallium"))

    expect(page).toContain("기준 2026년 10월 3개월 수입 단가")
    expect(page).toContain("3개월 수입 단가 ($/kg)")
    expect(page).not.toContain("월평균")
  })

  it("비교 값이 없는 변동률은 비워 둔다", async () => {
    const page = text(await render("iron"))

    expect(page).toContain("1년 —")
    expect(page).toContain("5년 —")
  })

  it("대리 가격은 무엇의 가격인지 밝히고 kg당 가격이 없다", async () => {
    const page = text(await render("iron"))

    expect(page).toContain("철광석(Fe 62%) $90.60 /dmtu")
    expect(page).not.toContain("/kg")
  })

  it("가격이 없는 자원은 빈 자리를 유지한다", async () => {
    const page = text(await render("lithium"))

    expect(page).toContain("가격 데이터가 아직 없습니다")
    expect(page).toContain("데이터 기준일과 출처: 아직 없음")
  })
})

function section(html: string, title: string): string | null {
  const re = new RegExp(
    `<section[^>]*>\\s*<h2[^>]*>${title}(?:<|\\s)[\\s\\S]*?</section>`
  )
  const match = re.exec(html.replace(/<!-- -->/g, ""))
  return match ? text(match[0]) : null
}

describe("공부 섹션", () => {
  it("한 줄 요약과 가격을 움직이는 요인을 보여준다", async () => {
    const study = section(await render("copper"), "공부")

    expect(study).toContain("전기를 잘 통해 전선과 모터에 쓰는 산업금속이다.")
    expect(study).toContain("가격을 움직이는 요인")
    expect(study).toContain("중국 건설·전력망 투자")
  })

  it("가격 요인을 줄마다 한 항목으로 나열한다", async () => {
    const html = await render("copper")

    expect(html).toContain("<li>중국 건설·전력망 투자</li>")
    expect(html).toContain("<li>칠레·페루 광산 공급 차질</li>")
  })

  it("주요 생산국을 한글 이름으로, 비중 순으로, 나머지는 기타로 묶어 기준 연도와 함께 보여준다", async () => {
    const study = section(await render("copper"), "공부")!

    expect(study).toContain("주요 생산국 (2024년 기준)")
    expect(study).toMatch(/칠레 24% 콩고민주공화국 14\.5% 페루 10% 기타 51\.5%/)
    expect(study).not.toContain("미국")
  })

  it("주요 용도를 비중 순으로, 나머지는 기타로 묶어 기준 연도와 함께 보여준다", async () => {
    const study = section(await render("copper"), "공부")!

    expect(study).toContain("주요 용도 (2023년 기준)")
    expect(study).toMatch(/건설 45% 전선 30% 기타 25%/)
  })

  it("초안이면 공부 섹션에 초안 표시를 붙이고, 검수 완료면 붙이지 않는다", async () => {
    expect(section(await render("copper"), "공부")).toContain("초안")

    await db
      .update(schema.resources)
      .set({ reviewStatus: "reviewed" })
      .where(eq(schema.resources.slug, "copper"))
    try {
      expect(section(await render("copper"), "공부")).not.toContain("초안")
    } finally {
      await db
        .update(schema.resources)
        .set({ reviewStatus: "draft" })
        .where(eq(schema.resources.slug, "copper"))
    }
  })

  it("공부 데이터가 없는 자원은 공부·연관 산업·연관 종목 섹션을 감춘다", async () => {
    const html = await render("lithium")

    expect(section(html, "공부")).toBeNull()
    expect(section(html, "연관 산업")).toBeNull()
    expect(section(html, "연관 종목")).toBeNull()
    expect(section(html, "가격")).not.toBeNull()
  })
})

describe("연관 산업 섹션", () => {
  it("산업을 수요 비중 순으로 나열한다", async () => {
    const industries = section(await render("copper"), "연관 산업")!

    expect(industries).toMatch(/건설 45%.*전선 30%/)
    expect(industries).toContain("전력·통신 케이블")
  })
})

describe("연관 종목 섹션", () => {
  it("시장과 관계 유형으로 묶는다", async () => {
    const stocks = section(await render("copper"), "연관 종목")!

    expect(stocks).toMatch(
      /한국 소비자 풍산 .*대한전선 .*미국 생산자 Freeport-McMoRan .*추종 상품 United States Copper Index Fund/
    )
  })

  it("종목마다 이름, 티커, 상품 유형, 노출도, 근거 메모를 보여준다", async () => {
    const stocks = section(await render("copper"), "연관 종목")!

    expect(stocks).toContain("풍산")
    expect(stocks).toContain("103140")
    expect(stocks).toContain("주식")
    expect(stocks).toContain("노출도 상")
    expect(stocks).toContain("신동 제품의 원재료가 전기동이다")
    expect(stocks).toContain("CPER")
    expect(stocks).toContain("ETF")
  })

  it("외부 시세 링크를 새 탭으로 연다", async () => {
    const html = await render("copper")

    expect(html).toContain(
      'href="https://finance.naver.com/item/main.naver?code=103140" target="_blank" rel="noopener noreferrer"'
    )
    expect(html).toContain(
      'href="https://finance.yahoo.com/quote/FCX" target="_blank" rel="noopener noreferrer"'
    )
  })

  it("종목 이름은 종목 상세로 간다", async () => {
    const html = await render("copper")

    expect(html).toMatch(/<a [^>]*href="\/stocks\/kr\/103140"[^>]*>풍산<\/a>/)
    expect(html).toMatch(
      /<a [^>]*href="\/stocks\/us\/FCX"[^>]*>Freeport-McMoRan<\/a>/
    )
  })

  it("초안인 노출에만 초안 표시를 붙인다", async () => {
    const stocks = section(await render("copper"), "연관 종목")!

    expect(stocks).toMatch(/대한전선 .*초안/)
    expect(stocks.match(/초안/g)).toHaveLength(1)
  })
})
