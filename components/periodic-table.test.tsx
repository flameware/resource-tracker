import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { listElements } from "@/db/queries/elements"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb } from "@/db/test-db"
import {
  groupByPrimaryCategory,
  withRates,
  type HeatElement,
} from "@/lib/elements"

import { CategoryList, PeriodicTable } from "./periodic-table"

let elements: HeatElement[]

beforeAll(async () => {
  const db = await createTestDb()
  await seedElements(db)
  elements = withRates(
    await listElements(db),
    new Map([
      ["copper", { "1m": -0.0964, "1y": 0.2127, "5y": 0.3425 }],
      ["gold", { "1m": 0.0004, "1y": 0.5, "5y": null }],
      ["iron", { "1m": null, "1y": null, "5y": null }],
    ])
  )
})

function links(html: string) {
  return [...html.matchAll(/<a [^>]*>/g)].map(([tag]) => ({
    href: /href="([^"]+)"/.exec(tag)?.[1],
    label: /aria-label="([^"]+)"/.exec(tag)?.[1],
    grade: /data-grade="([^"]+)"/.exec(tag)?.[1],
    tone: /data-tone="([^"]+)"/.exec(tag)?.[1],
    level: /data-level="([^"]+)"/.exec(tag)?.[1],
  }))
}

describe("PeriodicTable", () => {
  it("118칸이 모두 자원 상세로 이어진다", () => {
    const html = renderToStaticMarkup(
      <PeriodicTable elements={elements} period="1y" />
    )
    const found = links(html)
    expect(found).toHaveLength(118)
    expect(new Set(found.map((l) => l.href)).size).toBe(118)
    expect(found.map((l) => l.href)).toContain("/resources/copper")
  })

  it("칸의 이름과 색 단계가 고른 기간의 변동률을 따른다", () => {
    const year = links(
      renderToStaticMarkup(<PeriodicTable elements={elements} period="1y" />)
    )
    const month = links(
      renderToStaticMarkup(<PeriodicTable elements={elements} period="1m" />)
    )
    expect(year.find((l) => l.href === "/resources/copper")).toEqual({
      href: "/resources/copper",
      label: "구리 Cu, 원자번호 29, A등급, 1년 +21.3%",
      grade: "A",
      tone: "up",
      level: "2",
    })
    expect(month.find((l) => l.href === "/resources/copper")).toMatchObject({
      label: "구리 Cu, 원자번호 29, A등급, 1개월 −9.6%",
      tone: "down",
      level: "2",
    })
    expect(month.find((l) => l.href === "/resources/gold")).toMatchObject({
      label: "금 Au, 원자번호 79, A등급, 1개월 0.0%",
      tone: "flat",
    })
  })

  it("칸 안에 부호가 붙은 변동률을 글자로 쓴다", () => {
    const html = renderToStaticMarkup(
      <PeriodicTable elements={elements} period="1m" />
    )
    expect(html).toContain(">−9.6%<")
  })

  it("변동률이 없는 A·B등급 칸은 중립이고 이름에 없다고 밝힌다", () => {
    const found = links(
      renderToStaticMarkup(<PeriodicTable elements={elements} period="5y" />)
    )
    expect(found.find((l) => l.href === "/resources/iron")).toMatchObject({
      label: "철 Fe, 원자번호 26, A등급, 5년 변동률 없음",
      tone: "none",
      level: "0",
    })
    expect(found.find((l) => l.href === "/resources/terbium")).toMatchObject({
      label: "테르븀 Tb, 원자번호 65, B등급, 5년 변동률 없음",
      tone: "none",
    })
  })

  it("C등급 칸도 눌러서 들어갈 수 있다", () => {
    const html = renderToStaticMarkup(
      <PeriodicTable elements={elements} period="1y" />
    )
    const francium = links(html).find((l) => l.href === "/resources/francium")
    expect(francium).toEqual({
      href: "/resources/francium",
      label: "프랑슘 Fr, 원자번호 87, C등급",
      grade: "C",
      tone: undefined,
      level: undefined,
    })
  })
})

describe("CategoryList", () => {
  it("주 카테고리마다 한 번씩, 118개 원소를 빠짐없이 보여준다", () => {
    const groups = groupByPrimaryCategory(elements)
    const html = renderToStaticMarkup(
      <CategoryList groups={groups} period="1y" />
    )
    expect(links(html)).toHaveLength(118)
    expect(groups[0]?.category.nameKo).toBe("귀금속")
    expect(groups.at(-1)?.category.nameKo).toBe("방사성·인공 원소")
  })

  it("주기율표와 같은 변동률을 이름과 글자로 보여준다", () => {
    const groups = groupByPrimaryCategory(elements)
    const html = renderToStaticMarkup(
      <CategoryList groups={groups} period="1y" />
    )
    expect(links(html).find((l) => l.href === "/resources/copper")).toEqual({
      href: "/resources/copper",
      label: "구리 Cu, 원자번호 29, A등급, 1년 +21.3%",
      grade: "A",
      tone: "up",
      level: "2",
    })
    expect(html).toContain(">+21.3%<")
  })
})
