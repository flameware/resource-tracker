import { asc, desc, eq } from "drizzle-orm"

import type { CategoryRef } from "@/lib/elements"
import type { ExposureItem } from "@/lib/study"

import { getDb, type Db } from "../index"
import {
  categories,
  exposures,
  industries,
  productions,
  resourceCategories,
  resources,
  stocks,
  usages,
} from "../schema"

/** 한 기준 연도의 비중 목록. 비중 순 정렬과 '기타'는 화면이 정한다. */
export type YearShares<T> = { year: number; rows: (T & { share: number })[] }

export type Production = { countryCode: string }
export type Usage = { slug: string; nameKo: string; description: string | null }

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
> & {
  categories: (CategoryRef & { isPrimary: boolean })[]
  /** 가장 최근 기준 연도의 주요 생산국. 없으면 null. */
  productions: YearShares<Production> | null
  /** 가장 최근 기준 연도의 용도 비중. 없으면 null. */
  usages: YearShares<Usage> | null
  exposures: ExposureItem[]
}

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

  const [prodRows, usageRows, exposureRows] = await Promise.all([
    db
      .select({
        countryCode: productions.countryCode,
        share: productions.share,
        year: productions.year,
      })
      .from(productions)
      .where(eq(productions.resourceId, id)),
    db
      .select({
        slug: industries.slug,
        nameKo: industries.nameKo,
        description: industries.description,
        share: usages.share,
        year: usages.year,
      })
      .from(usages)
      .innerJoin(industries, eq(industries.id, usages.industryId))
      .where(eq(usages.resourceId, id)),
    db
      .select({
        market: stocks.market,
        ticker: stocks.ticker,
        name: stocks.name,
        productType: stocks.productType,
        relation: exposures.relation,
        intensity: exposures.intensity,
        rationale: exposures.rationale,
        reviewStatus: exposures.reviewStatus,
      })
      .from(exposures)
      .innerJoin(stocks, eq(stocks.id, exposures.stockId))
      .where(eq(exposures.resourceId, id)),
  ])

  return {
    ...rest,
    categories: cats,
    productions: latestYear(prodRows),
    usages: latestYear(usageRows),
    exposures: exposureRows,
  }
}

function latestYear<T extends { year: number; share: number }>(
  rows: T[]
): YearShares<T> | null {
  if (rows.length === 0) return null
  const year = Math.max(...rows.map((r) => r.year))
  return { year, rows: rows.filter((r) => r.year === year) }
}
