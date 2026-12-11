import { and, asc, eq } from "drizzle-orm"

import type { NonElementCard } from "@/lib/non-elements"

import { getDb, type Db } from "../index"
import { categories, resourceCategories, resources } from "../schema"

export async function listNonElements(
  db: Db = getDb()
): Promise<NonElementCard[]> {
  const rows = await db
    .select({
      slug: resources.slug,
      nameKo: resources.nameKo,
      nameEn: resources.nameEn,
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
    .where(eq(resources.kind, "non_element"))
    .orderBy(asc(categories.sortOrder), asc(resources.id))

  return rows.map((r) => ({
    slug: r.slug,
    nameKo: r.nameKo,
    nameEn: r.nameEn,
    grade: r.grade,
    primaryCategory: {
      slug: r.categorySlug,
      nameKo: r.categoryNameKo,
      sortOrder: r.categorySortOrder,
    },
  }))
}
