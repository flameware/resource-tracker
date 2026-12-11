/**
 * 118개 원소 자원과 카테고리를 적재한다(#4). 여러 번 돌려도 결과가 같다.
 *
 * 시드가 정본인 것은 정체성(이름·기호·원자번호·칸)과 등급·가격 지표, 카테고리 배정이다.
 * 다시 돌리면 이 값들은 시드대로 되돌아간다. 공부 콘텐츠(요약, 가격 요인 등)와 검수 상태는
 * 건드리지 않는다 — 관리 화면과 3단계 AI 초안이 채우는 영역이다.
 */
import { gridPosition } from "@/lib/periodic-table"

import type { Db } from "../index"
import * as schema from "../schema"
import { CATEGORIES, ELEMENT_CATEGORIES, ELEMENT_PRICING } from "./catalog"
import { ELEMENTS } from "./elements"
import { relinkCategories, upsertCategories, upsertResources } from "./upsert"

export function elementSlug(nameEn: string): string {
  return nameEn.toLowerCase()
}

export function buildElementRows(): (typeof schema.resources.$inferInsert)[] {
  return ELEMENTS.map((e) => {
    const { row, col } = gridPosition(e.atomicNumber)
    const pricing = ELEMENT_PRICING[e.symbol] ?? { grade: "C" as const }
    return {
      slug: elementSlug(e.nameEn),
      kind: "element" as const,
      nameKo: e.nameKo,
      nameEn: e.nameEn,
      symbol: e.symbol,
      atomicNumber: e.atomicNumber,
      gridRow: row,
      gridCol: col,
      grade: pricing.grade,
      priceSource: pricing.priceSource ?? null,
      priceSeries: pricing.priceSeries ?? null,
      priceDivisor: pricing.priceDivisor ?? null,
      benchmarkLabel: pricing.benchmarkLabel ?? null,
      proxyLabel: pricing.proxyLabel ?? null,
      tradeUnit: pricing.tradeUnit ?? null,
      kgPerUnit: pricing.kgPerUnit ?? null,
    }
  })
}

export type SeedResult = { elements: number; categories: number; links: number }

export async function seedElements(db: Db): Promise<SeedResult> {
  return db.transaction(async (tx) => {
    const categoryId = await upsertCategories(tx, CATEGORIES)
    const resources = await upsertResources(tx, buildElementRows())
    const symbolOf = new Map(
      ELEMENTS.map((e) => [elementSlug(e.nameEn), e.symbol])
    )
    const links = await relinkCategories(tx, resources, categoryId, (slug) => {
      const symbol = symbolOf.get(slug)
      return symbol ? ELEMENT_CATEGORIES[symbol] : undefined
    })
    return {
      elements: resources.length,
      categories: categoryId.size,
      links,
    }
  })
}
