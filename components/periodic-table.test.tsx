import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, it } from "vitest"

import { listElements } from "@/db/queries/elements"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb } from "@/db/test-db"
import { groupByPrimaryCategory, type ElementCard } from "@/lib/elements"

import { CategoryList, PeriodicTable } from "./periodic-table"

let elements: ElementCard[]

beforeAll(async () => {
  const db = await createTestDb()
  await seedElements(db)
  elements = await listElements(db)
})

function links(html: string) {
  return [...html.matchAll(/<a [^>]*>/g)].map(([tag]) => ({
    href: /href="([^"]+)"/.exec(tag)?.[1],
    label: /aria-label="([^"]+)"/.exec(tag)?.[1],
    grade: /data-grade="([^"]+)"/.exec(tag)?.[1],
  }))
}

describe("PeriodicTable", () => {
  it("118칸이 모두 자원 상세로 이어진다", () => {
    const html = renderToStaticMarkup(<PeriodicTable elements={elements} />)
    const found = links(html)
    expect(found).toHaveLength(118)
    expect(new Set(found.map((l) => l.href)).size).toBe(118)
    expect(found).toContainEqual({
      href: "/resources/copper",
      label: "구리 Cu, 원자번호 29, A등급",
      grade: "A",
    })
  })

  it("C등급 칸도 눌러서 들어갈 수 있다", () => {
    const html = renderToStaticMarkup(<PeriodicTable elements={elements} />)
    const francium = links(html).find((l) => l.href === "/resources/francium")
    expect(francium?.grade).toBe("C")
  })
})

describe("CategoryList", () => {
  it("주 카테고리마다 한 번씩, 118개 원소를 빠짐없이 보여준다", () => {
    const groups = groupByPrimaryCategory(elements)
    const html = renderToStaticMarkup(<CategoryList groups={groups} />)
    expect(links(html)).toHaveLength(118)
    expect(groups[0]?.category.nameKo).toBe("귀금속")
    expect(groups.at(-1)?.category.nameKo).toBe("방사성·인공 원소")
  })
})
