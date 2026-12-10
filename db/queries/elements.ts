import { and, asc, eq } from "drizzle-orm"

import type { ElementCard } from "@/lib/elements"

import { getDb, type Db } from "../index"
import { categories, resourceCategories, resources } from "../schema"

export async function listElements(db: Db = getDb()): Promise<ElementCard[]> {
  const rows = await db
    .select({
      slug: resources.slug,
      symbol: resources.symbol,
      nameKo: resources.nameKo,
      atomicNumber: resources.atomicNumber,
      gridRow: resources.gridRow,
      gridCol: resources.gridCol,
      grade: resources.grade,
      categorySlug: categories.slug,
      categoryNameKo: categories.nameKo,
      categorySortOrder: categories.sortOrder,
    })
    .from(resources)
    .innerJoin(
      resourceCategories,
      and(
        eq(resourceCategories.resourceId, resources.id),
        eq(resourceCategories.isPrimary, true)
      )
    )
    .innerJoin(categories, eq(categories.id, resourceCategories.categoryId))
    .where(eq(resources.kind, "element"))
    .orderBy(asc(resources.atomicNumber))

  return rows.map((r) => {
    if (
      r.symbol === null ||
      r.atomicNumber === null ||
      r.gridRow === null ||
      r.gridCol === null
    ) {
      throw new Error(`element ${r.slug} is missing its periodic table fields`)
    }
    return {
      slug: r.slug,
      symbol: r.symbol,
      nameKo: r.nameKo,
      atomicNumber: r.atomicNumber,
      gridRow: r.gridRow,
      gridCol: r.gridCol,
      grade: r.grade,
      primaryCategory: {
        slug: r.categorySlug,
        nameKo: r.categoryNameKo,
        sortOrder: r.categorySortOrder,
      },
    }
  })
}
