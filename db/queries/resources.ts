import { asc, desc, eq } from "drizzle-orm"

import type { CategoryRef } from "@/lib/elements"

import { getDb, type Db } from "../index"
import { categories, resourceCategories, resources } from "../schema"

export type ResourceDetail = Pick<
  typeof resources.$inferSelect,
  | "slug"
  | "kind"
  | "nameKo"
  | "nameEn"
  | "symbol"
  | "atomicNumber"
  | "grade"
  | "benchmarkLabel"
  | "proxyLabel"
  | "tradeUnit"
  | "kgPerUnit"
  | "summary"
  | "priceDrivers"
  | "notInvestableReason"
  | "reviewStatus"
> & { categories: (CategoryRef & { isPrimary: boolean })[] }

export async function listResourceSlugs(db: Db = getDb()): Promise<string[]> {
  const rows = await db
    .select({ slug: resources.slug })
    .from(resources)
    .orderBy(asc(resources.id))
  return rows.map((r) => r.slug)
}

export async function getResource(
  slug: string,
  db: Db = getDb()
): Promise<ResourceDetail | null> {
  const [resource] = await db
    .select({
      id: resources.id,
      slug: resources.slug,
      kind: resources.kind,
      nameKo: resources.nameKo,
      nameEn: resources.nameEn,
      symbol: resources.symbol,
      atomicNumber: resources.atomicNumber,
      grade: resources.grade,
      benchmarkLabel: resources.benchmarkLabel,
      proxyLabel: resources.proxyLabel,
      tradeUnit: resources.tradeUnit,
      kgPerUnit: resources.kgPerUnit,
      summary: resources.summary,
      priceDrivers: resources.priceDrivers,
      notInvestableReason: resources.notInvestableReason,
      reviewStatus: resources.reviewStatus,
    })
    .from(resources)
    .where(eq(resources.slug, slug))
  if (!resource) return null
  const { id, ...rest } = resource

  const cats = await db
    .select({
      slug: categories.slug,
      nameKo: categories.nameKo,
      sortOrder: categories.sortOrder,
      isPrimary: resourceCategories.isPrimary,
    })
    .from(resourceCategories)
    .innerJoin(categories, eq(categories.id, resourceCategories.categoryId))
    .where(eq(resourceCategories.resourceId, id))
    .orderBy(desc(resourceCategories.isPrimary), asc(categories.sortOrder))

  return { ...rest, categories: cats }
}
