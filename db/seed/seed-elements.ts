/**
 * 118개 원소 자원과 카테고리를 적재한다(#4). 여러 번 돌려도 결과가 같다.
 *
 * 시드가 정본인 것은 정체성(이름·기호·원자번호·칸)과 등급·가격 지표, 카테고리 배정이다.
 * 다시 돌리면 이 값들은 시드대로 되돌아간다. 공부 콘텐츠(요약, 가격 요인 등)와 검수 상태는
 * 건드리지 않는다 — 관리 화면과 3단계 AI 초안이 채우는 영역이다.
 */
import { inArray, sql } from "drizzle-orm"

import { gridPosition } from "@/lib/periodic-table"

import type { Db } from "../index"
import * as schema from "../schema"
import { CATEGORIES, ELEMENT_CATEGORIES, ELEMENT_PRICING } from "./catalog"
import { ELEMENTS } from "./elements"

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
    const categories = await tx
      .insert(schema.categories)
      .values([...CATEGORIES])
      .onConflictDoUpdate({
        target: schema.categories.slug,
        set: {
          nameKo: sql`excluded.name_ko`,
          sortOrder: sql`excluded.sort_order`,
        },
      })
      .returning({ id: schema.categories.id, slug: schema.categories.slug })
    const categoryId = new Map(categories.map((c) => [c.slug, c.id]))

    const resources = await tx
      .insert(schema.resources)
      .values(buildElementRows())
      .onConflictDoUpdate({
        target: schema.resources.slug,
        set: {
          kind: sql`excluded.kind`,
          nameKo: sql`excluded.name_ko`,
          nameEn: sql`excluded.name_en`,
          symbol: sql`excluded.symbol`,
          atomicNumber: sql`excluded.atomic_number`,
          gridRow: sql`excluded.grid_row`,
          gridCol: sql`excluded.grid_col`,
          grade: sql`excluded.grade`,
          priceSource: sql`excluded.price_source`,
          priceSeries: sql`excluded.price_series`,
          benchmarkLabel: sql`excluded.benchmark_label`,
          proxyLabel: sql`excluded.proxy_label`,
          tradeUnit: sql`excluded.trade_unit`,
          kgPerUnit: sql`excluded.kg_per_unit`,
          updatedAt: sql`now()`,
        },
      })
      .returning({ id: schema.resources.id, symbol: schema.resources.symbol })

    const resourceIds = resources.map((r) => r.id)
    await tx
      .delete(schema.resourceCategories)
      .where(inArray(schema.resourceCategories.resourceId, resourceIds))

    const links = resources.flatMap((r) => {
      const slugs = r.symbol ? ELEMENT_CATEGORIES[r.symbol] : undefined
      if (!slugs?.length) throw new Error(`no category for element ${r.symbol}`)
      return slugs.map((slug, i) => {
        const id = categoryId.get(slug)
        if (id === undefined) throw new Error(`unknown category ${slug}`)
        return { resourceId: r.id, categoryId: id, isPrimary: i === 0 }
      })
    })
    await tx.insert(schema.resourceCategories).values(links)

    return {
      elements: resources.length,
      categories: categories.length,
      links: links.length,
    }
  })
}
