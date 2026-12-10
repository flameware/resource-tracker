import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { getResource, listResourceSlugs } from "@/db/queries/resources"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"

import { ResourceDetailView } from "./resource-detail"

let db: TestDb

beforeAll(async () => {
  db = await createTestDb()
  await seedElements(db)
})

async function render(slug: string) {
  const resource = await getResource(slug, db)
  if (!resource) throw new Error(`no resource ${slug}`)
  return renderToStaticMarkup(<ResourceDetailView resource={resource} />)
}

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
    expect(html).toContain("데이터 기준일과 출처")
  })

  it("주 카테고리를 먼저, 굵게 보여준다", async () => {
    const html = await render("nickel")
    expect(html).toContain("<strong>산업금속</strong>")
    const text = html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")
    expect(text).toContain("산업금속, 배터리 금속")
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

  it("검수 전 콘텐츠에는 초안 표시가 붙는다", async () => {
    expect(await render("copper")).toContain("초안")
  })
})
