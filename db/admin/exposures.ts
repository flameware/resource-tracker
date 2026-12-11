import { and, asc, eq, sql } from "drizzle-orm"

import { getDb, type Db } from "../index"
import {
  exposures,
  resources,
  stocks,
  type Intensity,
  type Market,
  type ProductType,
  type Relation,
  type ReviewStatus,
} from "../schema"
import {
  isUniqueViolation,
  rejected,
  resourcePaths,
  stockPaths,
  type MutationResult,
} from "./mutation-result"

export type ExposureKey = {
  resourceId: number
  stockId: number
  relation: Relation
}

export type ExposureInput = ExposureKey & {
  intensity: Intensity
  rationale: string
}

export type AdminExposure = ExposureKey & {
  intensity: Intensity
  rationale: string
  reviewStatus: ReviewStatus
  market: Market
  ticker: string
  stockName: string
  productType: ProductType
}

export const RATIONALE_REQUIRED = "근거 메모를 입력하세요."
export const DUPLICATE_EXPOSURE =
  "이 종목은 이미 같은 관계 유형으로 붙어 있습니다."
const NOT_FOUND = "노출을 찾지 못했습니다. 화면을 새로 고치세요."

export type ExposureResource = {
  id: number
  slug: string
  nameKo: string
  exposureCount: number
  draftCount: number
}

export async function listExposureResources(
  db: Db = getDb()
): Promise<ExposureResource[]> {
  return db
    .select({
      id: resources.id,
      slug: resources.slug,
      nameKo: resources.nameKo,
      exposureCount: sql<number>`cast(count(${exposures.stockId}) as int)`,
      draftCount: sql<number>`cast(count(*) filter (where ${exposures.reviewStatus} = 'draft') as int)`,
    })
    .from(resources)
    .leftJoin(exposures, eq(exposures.resourceId, resources.id))
    .groupBy(resources.id)
    .orderBy(asc(resources.id))
}

export async function listExposures(
  resourceId: number,
  db: Db = getDb()
): Promise<AdminExposure[]> {
  return db
    .select({
      resourceId: exposures.resourceId,
      stockId: exposures.stockId,
      relation: exposures.relation,
      intensity: exposures.intensity,
      rationale: exposures.rationale,
      reviewStatus: exposures.reviewStatus,
      market: stocks.market,
      ticker: stocks.ticker,
      stockName: stocks.name,
      productType: stocks.productType,
    })
    .from(exposures)
    .innerJoin(stocks, eq(stocks.id, exposures.stockId))
    .where(eq(exposures.resourceId, resourceId))
    .orderBy(asc(exposures.relation), asc(stocks.market), asc(stocks.name))
}

export async function addExposure(
  input: ExposureInput,
  db: Db = getDb()
): Promise<MutationResult> {
  const rationale = input.rationale.trim()
  if (!rationale) return rejected(RATIONALE_REQUIRED)

  try {
    await db.insert(exposures).values({ ...input, rationale })
  } catch (error) {
    if (isUniqueViolation(error, "exposures_pkey"))
      return rejected(DUPLICATE_EXPOSURE)
    throw error
  }
  return touched(input, db)
}

export async function updateExposure(
  input: ExposureInput,
  db: Db = getDb()
): Promise<MutationResult> {
  const rationale = input.rationale.trim()
  if (!rationale) return rejected(RATIONALE_REQUIRED)

  const updated = await db
    .update(exposures)
    .set({ intensity: input.intensity, rationale })
    .where(keyOf(input))
    .returning({ resourceId: exposures.resourceId })
  if (updated.length === 0) return rejected(NOT_FOUND)
  return touched(input, db)
}

export async function setExposureReview(
  key: ExposureKey,
  reviewStatus: ReviewStatus,
  db: Db = getDb()
): Promise<MutationResult> {
  const updated = await db
    .update(exposures)
    .set({ reviewStatus })
    .where(keyOf(key))
    .returning({ resourceId: exposures.resourceId })
  if (updated.length === 0) return rejected(NOT_FOUND)
  return touched(key, db)
}

export async function deleteExposure(
  key: ExposureKey,
  db: Db = getDb()
): Promise<MutationResult> {
  const deleted = await db
    .delete(exposures)
    .where(keyOf(key))
    .returning({ resourceId: exposures.resourceId })
  if (deleted.length === 0) return rejected(NOT_FOUND)
  return touched(key, db)
}

async function touched(
  { resourceId, stockId }: { resourceId: number; stockId: number },
  db: Db
): Promise<MutationResult> {
  const [[resource], touchedStocks] = await Promise.all([
    db
      .select({ slug: resources.slug })
      .from(resources)
      .where(eq(resources.id, resourceId)),
    db
      .select({ market: stocks.market, ticker: stocks.ticker })
      .from(stocks)
      .where(eq(stocks.id, stockId)),
  ])
  return {
    ok: true,
    revalidate: [
      ...resourcePaths(resource ? [resource.slug] : []),
      ...stockPaths(touchedStocks),
    ],
  }
}

function keyOf(key: ExposureKey) {
  return and(
    eq(exposures.resourceId, key.resourceId),
    eq(exposures.stockId, key.stockId),
    eq(exposures.relation, key.relation)
  )
}
