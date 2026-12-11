import type { Db } from "../index"
import type * as schema from "../schema"
import { NON_ELEMENT_CATEGORIES, NON_ELEMENTS } from "./non-elements"
import { relinkCategories, upsertCategories, upsertResources } from "./upsert"

export function buildNonElementRows(): (typeof schema.resources.$inferInsert)[] {
  return NON_ELEMENTS.map((r) => ({
    slug: r.slug,
    kind: "non_element" as const,
    nameKo: r.nameKo,
    nameEn: r.nameEn,
    symbol: null,
    atomicNumber: null,
    gridRow: null,
    gridCol: null,
    grade: "A" as const,
    priceSource: "pink_sheet" as const,
    priceSeries: r.priceSeries,
    benchmarkLabel: r.benchmarkLabel,
    proxyLabel: null,
    tradeUnit: r.tradeUnit,
    kgPerUnit: r.kgPerUnit,
  }))
}

export type NonElementSeedResult = {
  resources: number
  categories: number
  links: number
}

export async function seedNonElements(db: Db): Promise<NonElementSeedResult> {
  return db.transaction(async (tx) => {
    const categoryId = await upsertCategories(tx, NON_ELEMENT_CATEGORIES)
    const resources = await upsertResources(tx, buildNonElementRows())
    const categoryOf = new Map(NON_ELEMENTS.map((r) => [r.slug, [r.category]]))
    const links = await relinkCategories(tx, resources, categoryId, (slug) =>
      categoryOf.get(slug)
    )
    return {
      resources: resources.length,
      categories: categoryId.size,
      links,
    }
  })
}
