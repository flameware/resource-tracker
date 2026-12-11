// 콘텐츠 공통 규칙(가격 요인 개수, 한·미 노출, 비중 합, 멱등성)은 seed-content.test.ts가 CONTENT 전체로 본다.
// 네 자원의 데이터 등급은 #59가 바꾸므로 여기서는 등급을 전제하지 않는다.
import { beforeAll, describe, expect, it } from "vitest"

import { getResource } from "../queries/resources"
import { createTestDb, type TestDb } from "../test-db"
import { CONTENT } from "./content"
import { MINOR_METALS_CONTENT } from "./content/c-to-a-minor-metals"
import { seedContent } from "./seed-content"
import { seedElements } from "./seed-elements"

const RESOURCES: Record<string, string> = {
  Ge: "germanium",
  In: "indium",
  Nb: "niobium",
  Sb: "antimony",
}

const bySymbol = (symbol: string) => {
  const found = MINOR_METALS_CONTENT.find((c) => c.symbol === symbol)
  if (!found) throw new Error(`${symbol} 콘텐츠 없음`)
  return found
}

describe("인듐·안티몬·니오븀·게르마늄 콘텐츠 초안", () => {
  it("자원마다 파일이 하나씩 있고 전체 콘텐츠에 들어간다", () => {
    expect(MINOR_METALS_CONTENT.map((c) => c.symbol).sort()).toEqual(
      Object.keys(RESOURCES).sort()
    )
    for (const c of MINOR_METALS_CONTENT) expect(CONTENT).toContain(c)
  })

  it.each(Object.keys(RESOURCES))(
    "%s: 가격 요인이 한국 수입 단가(CIF) 기준임을 밝힌다",
    (symbol) => {
      expect(bySymbol(symbol).priceDrivers.join("\n")).toMatch(
        /한국 수입 단가\(CIF\)/
      )
    }
  )

  it("인듐: USGS MCS 2026의 2025년 정제 생산으로 상위국을 싣는다", () => {
    const { production } = bySymbol("In")
    expect(production).toMatchObject({ year: 2025, worldTotal: 1_100 })
    expect(production.countries.slice(0, 3)).toEqual([
      ["CN", 760],
      ["KR", 180],
      ["JP", 65],
    ])
  })

  it("안티몬: USGS MCS 2026의 2025년 광산 생산으로 상위국을 싣는다", () => {
    const { production } = bySymbol("Sb")
    expect(production).toMatchObject({ year: 2025, worldTotal: 110_000 })
    expect(production.countries.slice(0, 3)).toEqual([
      ["CN", 40_000],
      ["RU", 32_000],
      ["TJ", 22_000],
    ])
  })

  it("게르마늄: 나라별 추정이 있는 마지막 해(2020, USGS 광물연보 2023)를 쓴다", () => {
    const { production } = bySymbol("Ge")
    expect(production).toMatchObject({ year: 2020, worldTotal: 140_000 })
    expect(production.countries).toEqual([
      ["CN", 95_000],
      ["RU", 5_000],
    ])
  })

  describe("적재", () => {
    let db: TestDb

    beforeAll(async () => {
      db = await createTestDb()
      await seedElements(db)
      await seedContent(db, MINOR_METALS_CONTENT)
    })

    it.each(Object.values(RESOURCES))(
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
