/**
 * 원소·비원소 시드가 함께 쓰는 적재 단계. 시드가 정본인 열(정체성, 등급·가격 지표)만 덮어쓰고,
 * 공부 콘텐츠와 검수 상태는 건드리지 않는다. 카테고리 연결은 넘긴 자원 것만 지우고 다시 넣는다.
 */
import { inArray, sql } from "drizzle-orm"

import type { Db } from "../index"
import * as schema from "../schema"
import type { CategorySeed } from "./catalog"

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]

export async function upsertCategories(
  tx: Tx,
  categories: readonly CategorySeed[]
): Promise<Map<string, number>> {
  const rows = await tx
    .insert(schema.categories)
    .values([...categories])
    .onConflictDoUpdate({
      target: schema.categories.slug,
      set: {
        nameKo: sql`excluded.name_ko`,
        sortOrder: sql`excluded.sort_order`,
      },
    })
    .returning({ id: schema.categories.id, slug: schema.categories.slug })
  return new Map(rows.map((c) => [c.slug, c.id]))
}

export async function upsertResources(
  tx: Tx,
  rows: (typeof schema.resources.$inferInsert)[]
): Promise<{ id: number; slug: string }[]> {
  return tx
    .insert(schema.resources)
    .values(rows)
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
    .returning({ id: schema.resources.id, slug: schema.resources.slug })
}

/** `categoriesOf(slug)`는 [주 카테고리, ...보조 카테고리]다. 연결 수를 돌려준다. */
export async function relinkCategories(
  tx: Tx,
  resources: { id: number; slug: string }[],
  categoryId: Map<string, number>,
  categoriesOf: (slug: string) => readonly string[] | undefined
): Promise<number> {
  await tx.delete(schema.resourceCategories).where(
    inArray(
      schema.resourceCategories.resourceId,
      resources.map((r) => r.id)
    )
  )
  const links = resources.flatMap((r) => {
    const slugs = categoriesOf(r.slug)
    if (!slugs?.length) throw new Error(`no category for resource ${r.slug}`)
    return slugs.map((slug, i) => {
      const id = categoryId.get(slug)
      if (id === undefined) throw new Error(`unknown category ${slug}`)
      return { resourceId: r.id, categoryId: id, isPrimary: i === 0 }
    })
  })
  await tx.insert(schema.resourceCategories).values(links)
  return links.length
}
