/** 관리 화면의 산업 편집(#27): 이름과 설명만 고친다. 슬러그는 시드가 정한 그대로 둔다. */
import { asc, eq } from "drizzle-orm"

import { getDb, type Db } from "../index"
import { industries, resources, usages } from "../schema"
import { rejected, resourcePaths, type MutationResult } from "./mutation-result"

export type AdminIndustry = typeof industries.$inferSelect

export type IndustryInput = { nameKo: string; description: string }

export async function listIndustries(
  db: Db = getDb()
): Promise<AdminIndustry[]> {
  return db.select().from(industries).orderBy(asc(industries.nameKo))
}

export async function updateIndustry(
  id: number,
  input: IndustryInput,
  db: Db = getDb()
): Promise<MutationResult> {
  const nameKo = input.nameKo.trim()
  if (!nameKo) return rejected("산업 이름을 입력하세요.")
  const description = input.description.trim() || null

  const updated = await db
    .update(industries)
    .set({ nameKo, description })
    .where(eq(industries.id, id))
    .returning({ id: industries.id })
  if (updated.length === 0)
    return rejected("산업을 찾지 못했습니다. 화면을 새로 고치세요.")

  const linked = await db
    .selectDistinct({ slug: resources.slug })
    .from(usages)
    .innerJoin(resources, eq(resources.id, usages.resourceId))
    .where(eq(usages.industryId, id))
  return { ok: true, revalidate: resourcePaths(linked.map((r) => r.slug)) }
}
