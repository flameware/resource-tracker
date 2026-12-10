import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { eq } from "drizzle-orm"

import { applyPrices } from "@/db/prices/apply-prices"
import { getPriceHistory } from "@/db/queries/prices"
import { getResource, listResourceSlugs } from "@/db/queries/resources"
import * as schema from "@/db/schema"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"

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
})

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

  it("A등급은 기본 정보와 가격·공부·연관 산업·연관 종목 자리를 갖는다", async () => {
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

  it("검수 전 콘텐츠에는 초안 표시가 붙는다", async () => {
    expect(await render("copper")).toContain("초안")
  })
})
