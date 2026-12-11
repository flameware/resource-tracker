/**
 * 관리 화면(콘텐츠)의 읽기와 쓰기. 공개 상세 페이지는 `./resources`의 `getResource`로 같은 행을 읽는다.
 *
 * 생산국·용도 비중은 기준 연도를 모두 포함해 통째로 받아 바꾼다(빠진 행은 지운다). 입력 검증은
 * `lib/content-form.ts`가 먼저 한다.
 */
import { and, asc, eq, inArray, sql, type SQL } from "drizzle-orm"

import type { ContentInput } from "@/lib/content-form"

import {
  rejected,
  resourcePaths,
  type MutationResult,
} from "../admin/mutation-result"
import { getDb, type Db } from "../index"
import {
  industries,
  productions,
  resources,
  usages,
  type Grade,
  type ReviewStatus,
} from "../schema"

export type ReviewFilter = { grade?: Grade; reviewStatus?: ReviewStatus }

export type ReviewListItem = Pick<
  typeof resources.$inferSelect,
  "slug" | "nameKo" | "symbol" | "kind" | "grade" | "reviewStatus" | "updatedAt"
>

export type IndustryOption = { id: number; slug: string; nameKo: string }

export type ResourceContent = Pick<
  typeof resources.$inferSelect,
  | "slug"
  | "nameKo"
  | "symbol"
  | "grade"
  | "reviewStatus"
  | "summary"
  | "priceDrivers"
  | "notInvestableReason"
> & {
  productions: { countryCode: string; share: number; year: number }[]
  usages: {
    industryId: number
    industrySlug: string
    industryNameKo: string
    share: number
    year: number
  }[]
}

/** 초안을 먼저 보여준다. 그 안에서는 원자번호 순이고 비원소 자원은 뒤에 온다. */
export async function listResourcesForReview(
  filter: ReviewFilter,
  db: Db = getDb()
): Promise<ReviewListItem[]> {
  const where: SQL[] = []
  if (filter.grade) where.push(eq(resources.grade, filter.grade))
  if (filter.reviewStatus)
    where.push(eq(resources.reviewStatus, filter.reviewStatus))

  return db
    .select({
      slug: resources.slug,
      nameKo: resources.nameKo,
      symbol: resources.symbol,
      kind: resources.kind,
      grade: resources.grade,
      reviewStatus: resources.reviewStatus,
      updatedAt: resources.updatedAt,
    })
    .from(resources)
    .where(and(...where))
    .orderBy(
      sql`case when ${resources.reviewStatus} = 'draft' then 0 else 1 end`,
      sql`${resources.atomicNumber} asc nulls last`,
      asc(resources.id)
    )
}

export async function listIndustries(
  db: Db = getDb()
): Promise<IndustryOption[]> {
  return db
    .select({
      id: industries.id,
      slug: industries.slug,
      nameKo: industries.nameKo,
    })
    .from(industries)
    .orderBy(asc(industries.nameKo))
}

export async function getResourceContent(
  slug: string,
  db: Db = getDb()
): Promise<ResourceContent | null> {
  const [resource] = await db
    .select({
      id: resources.id,
      slug: resources.slug,
      nameKo: resources.nameKo,
      symbol: resources.symbol,
      grade: resources.grade,
      reviewStatus: resources.reviewStatus,
      summary: resources.summary,
      priceDrivers: resources.priceDrivers,
      notInvestableReason: resources.notInvestableReason,
    })
    .from(resources)
    .where(eq(resources.slug, slug))
  if (!resource) return null
  const { id, ...rest } = resource

  const [prodRows, usageRows] = await Promise.all([
    db
      .select({
        countryCode: productions.countryCode,
        share: productions.share,
        year: productions.year,
      })
      .from(productions)
      .where(eq(productions.resourceId, id))
      .orderBy(
        sql`${productions.year} desc`,
        sql`${productions.share} desc`,
        asc(productions.countryCode)
      ),
    db
      .select({
        industryId: usages.industryId,
        industrySlug: industries.slug,
        industryNameKo: industries.nameKo,
        share: usages.share,
        year: usages.year,
      })
      .from(usages)
      .innerJoin(industries, eq(industries.id, usages.industryId))
      .where(eq(usages.resourceId, id))
      .orderBy(
        sql`${usages.year} desc`,
        sql`${usages.share} desc`,
        asc(industries.slug)
      ),
  ])

  return { ...rest, productions: prodRows, usages: usageRows }
}

/** 글과 비중을 저장한다. 검수 상태는 건드리지 않는다. */
export async function saveResourceContent(
  slug: string,
  input: ContentInput,
  db: Db = getDb()
): Promise<MutationResult> {
  return db.transaction(async (tx) => {
    const [resource] = await tx
      .select({ id: resources.id })
      .from(resources)
      .where(eq(resources.slug, slug))
    if (!resource) return rejected("자원을 찾지 못했습니다.")

    const newIndustries = input.usages.flatMap(({ industry }) =>
      "id" in industry ? [] : [industry]
    )
    if (newIndustries.length > 0) {
      const [taken] = await tx
        .select({ slug: industries.slug })
        .from(industries)
        .where(
          inArray(
            industries.slug,
            newIndustries.map((i) => i.slug)
          )
        )
        .limit(1)
      if (taken) {
        return rejected(
          `산업 slug '${taken.slug}'는 이미 있습니다. 목록에서 고르세요.`
        )
      }
    }

    const createdIds = new Map<string, number>()
    for (const industry of newIndustries) {
      if (createdIds.has(industry.slug)) continue
      const [row] = await tx
        .insert(industries)
        .values({ slug: industry.slug, nameKo: industry.nameKo })
        .returning({ id: industries.id })
      createdIds.set(industry.slug, row!.id)
    }

    await tx
      .update(resources)
      .set({
        summary: input.summary,
        priceDrivers: input.priceDrivers,
        notInvestableReason: input.notInvestableReason,
      })
      .where(eq(resources.id, resource.id))

    await tx.delete(productions).where(eq(productions.resourceId, resource.id))
    if (input.productions.length > 0) {
      await tx
        .insert(productions)
        .values(
          input.productions.map((p) => ({ ...p, resourceId: resource.id }))
        )
    }

    await tx.delete(usages).where(eq(usages.resourceId, resource.id))
    if (input.usages.length > 0) {
      await tx.insert(usages).values(
        input.usages.map(({ industry, share, year }) => ({
          resourceId: resource.id,
          industryId:
            "id" in industry ? industry.id : createdIds.get(industry.slug)!,
          share,
          year,
        }))
      )
    }

    return { ok: true, revalidate: resourcePaths([slug]) }
  })
}

export async function setReviewStatus(
  slug: string,
  status: ReviewStatus,
  db: Db = getDb()
): Promise<MutationResult> {
  const updated = await db
    .update(resources)
    .set({ reviewStatus: status })
    .where(eq(resources.slug, slug))
    .returning({ id: resources.id })
  if (updated.length === 0) return rejected("자원을 찾지 못했습니다.")
  return { ok: true, revalidate: resourcePaths([slug]) }
}
