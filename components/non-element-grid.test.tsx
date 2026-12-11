import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { listNonElements } from "@/db/queries/non-elements"
import { seedElements } from "@/db/seed/seed-elements"
import { seedNonElements } from "@/db/seed/seed-non-elements"
import { createTestDb } from "@/db/test-db"
import { withRates } from "@/lib/elements"
import { groupNonElements, type HeatNonElement } from "@/lib/non-elements"

import { NonElementGrid } from "./non-element-grid"
import { NonElementHeatmap } from "./non-element-heatmap"

let resources: HeatNonElement[]

beforeAll(async () => {
  const db = await createTestDb()
  await seedElements(db)
  await seedNonElements(db)
  resources = withRates(
    await listNonElements(db),
    new Map([
      ["crude-oil", { "1m": -0.0964, "1y": 0.2127, "5y": 0.3425 }],
      ["wheat", { "1m": 0.0004, "1y": -0.5, "5y": null }],
    ])
  )
})

function links(html: string) {
  return [...html.matchAll(/<a [^>]*>/g)].map(([tag]) => ({
    href: /href="([^"]+)"/.exec(tag)?.[1],
    label: /aria-label="([^"]+)"/.exec(tag)?.[1],
    tone: /data-tone="([^"]+)"/.exec(tag)?.[1],
    level: /data-level="([^"]+)"/.exec(tag)?.[1],
  }))
}

function headings(html: string) {
  return [...html.matchAll(/<h2[^>]*>([^<]+)/g)].map(([, text]) => text.trim())
}

describe("NonElementGrid", () => {
  it("에너지, 곡물, 소프트, 목재, 비료 순으로 카테고리별로 묶는다", () => {
    const html = renderToStaticMarkup(
      <NonElementGrid groups={groupNonElements(resources)} period="1y" />
    )
    expect(headings(html)).toEqual(["에너지", "곡물", "소프트", "목재", "비료"])
    const energy = /<section[^>]*cat-energy[\s\S]*?<\/section>/.exec(html)?.[0]
    expect(links(energy ?? "").map((l) => l.href)).toEqual([
      "/resources/crude-oil",
      "/resources/natural-gas",
      "/resources/coal",
    ])
  })

  it("원소는 넣지 않고 비원소 자원 15개가 모두 상세로 이어진다", () => {
    const found = links(
      renderToStaticMarkup(
        <NonElementGrid groups={groupNonElements(resources)} period="1y" />
      )
    )
    expect(found).toHaveLength(15)
    expect(found.map((l) => l.href)).toContain("/resources/urea")
    expect(found.map((l) => l.href)).not.toContain("/resources/copper")
  })

  it("카드 색은 홈과 같은 기간별 단계 규칙을 따른다", () => {
    const year = links(
      renderToStaticMarkup(
        <NonElementGrid groups={groupNonElements(resources)} period="1y" />
      )
    )
    const month = links(
      renderToStaticMarkup(
        <NonElementGrid groups={groupNonElements(resources)} period="1m" />
      )
    )
    expect(year.find((l) => l.href === "/resources/crude-oil")).toEqual({
      href: "/resources/crude-oil",
      label: "원유, A등급, 1년 +21.3%",
      tone: "up",
      level: "2",
    })
    expect(year.find((l) => l.href === "/resources/wheat")).toMatchObject({
      label: "밀, A등급, 1년 −50.0%",
      tone: "down",
      level: "3",
    })
    expect(month.find((l) => l.href === "/resources/crude-oil")).toMatchObject({
      tone: "down",
      level: "2",
    })
    expect(month.find((l) => l.href === "/resources/wheat")).toMatchObject({
      tone: "flat",
      level: "0",
    })
    expect(year.find((l) => l.href === "/resources/coal")).toMatchObject({
      label: "석탄, A등급, 1년 변동률 없음",
      tone: "none",
    })
  })

  it("칠한 카드는 홈 칸과 같은 색 클래스를 쓴다", () => {
    const html = renderToStaticMarkup(
      <NonElementGrid groups={groupNonElements(resources)} period="1y" />
    )
    const tag = (slug: string) =>
      new RegExp(`<a [^>]*href="/resources/${slug}"[^>]*>`).exec(html)?.[0]
    expect(tag("crude-oil")).toContain("bg-heat-up-2")
    expect(tag("wheat")).toContain("bg-heat-down-3")
    expect(html).toContain(">+21.3%<")
  })
})

describe("NonElementHeatmap", () => {
  const render = () =>
    renderToStaticMarkup(<NonElementHeatmap resources={resources} />)

  it("홈처럼 1년 변동률로 시작하고 기간 전환과 범례를 둔다", () => {
    const html = render()
    expect(html).toContain('aria-label="원유, A등급, 1년 +21.3%"')
    expect(html).toContain('aria-label="변동률 기간"')
    expect(html).toMatch(/aria-checked="true"[^>]*>1년</)
    expect(html).toContain('aria-label="색 범례"')
    expect(html).toContain("+30% 이상")
  })
})
