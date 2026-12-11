import { and, asc, eq } from "drizzle-orm"

import type { StockListItem } from "@/lib/stocks"

import { getDb, type Db } from "../index"
import {
  exposures,
  RELATIONS,
  resources,
  stocks,
  type Intensity,
  type Market,
  type Relation,
  type ReviewStatus,
} from "../schema"

export type StockExposure = {
  resource: { slug: string; nameKo: string; symbol: string | null }
  relation: Relation
  intensity: Intensity
  rationale: string
  reviewStatus: ReviewStatus
}

export type StockDetail = Omit<StockListItem, "exposures"> & {
  exposures: StockExposure[]
}

function byResourceThenRelation(
  a: { resource: { nameKo: string }; relation: Relation },
  b: { resource: { nameKo: string }; relation: Relation }
) {
  return (
    a.resource.nameKo.localeCompare(b.resource.nameKo, "ko") ||
    RELATIONS.indexOf(a.relation) - RELATIONS.indexOf(b.relation)
  )
}

export async function listStockItems(
  db: Db = getDb()
): Promise<StockListItem[]> {
  const [stockRows, exposureRows] = await Promise.all([
    db
      .select({
        id: stocks.id,
        market: stocks.market,
        ticker: stocks.ticker,
        name: stocks.name,
        productType: stocks.productType,
      })
      .from(stocks)
      .orderBy(asc(stocks.market)),
    db
      .select({
        stockId: exposures.stockId,
        resource: { slug: resources.slug, nameKo: resources.nameKo },
        relation: exposures.relation,
      })
      .from(exposures)
      .innerJoin(resources, eq(resources.id, exposures.resourceId)),
  ])

  // DB 정렬은 대문자가 소문자보다 앞선다(abrdn이 맨 뒤로 간다). 이름 순은 여기서 맞춘다.
  const byName = (
    a: (typeof stockRows)[number],
    b: (typeof stockRows)[number]
  ) =>
    a.market.localeCompare(b.market) ||
    a.name.localeCompare(b.name, "ko", { sensitivity: "base" }) ||
    a.ticker.localeCompare(b.ticker)

  return stockRows.sort(byName).map(({ id, ...stock }) => ({
    ...stock,
    exposures: exposureRows
      .filter((e) => e.stockId === id)
      .sort(byResourceThenRelation)
      .map(({ resource, relation }) => ({ resource, relation })),
  }))
}

export async function listStockParams(
  db: Db = getDb()
): Promise<{ market: string; ticker: string }[]> {
  const rows = await db
    .select({ market: stocks.market, ticker: stocks.ticker })
    .from(stocks)
    .orderBy(asc(stocks.market), asc(stocks.ticker))
  return rows.map((r) => ({ market: r.market.toLowerCase(), ticker: r.ticker }))
}

export async function getStock(
  market: Market,
  ticker: string,
  db: Db = getDb()
): Promise<StockDetail | null> {
  const [stock] = await db
    .select({
      id: stocks.id,
      market: stocks.market,
      ticker: stocks.ticker,
      name: stocks.name,
      productType: stocks.productType,
    })
    .from(stocks)
    .where(and(eq(stocks.market, market), eq(stocks.ticker, ticker)))
  if (!stock) return null
  const { id, ...rest } = stock

  const rows = await db
    .select({
      resource: {
        slug: resources.slug,
        nameKo: resources.nameKo,
        symbol: resources.symbol,
      },
      relation: exposures.relation,
      intensity: exposures.intensity,
      rationale: exposures.rationale,
      reviewStatus: exposures.reviewStatus,
    })
    .from(exposures)
    .innerJoin(resources, eq(resources.id, exposures.resourceId))
    .where(eq(exposures.stockId, id))

  return { ...rest, exposures: rows.sort(byResourceThenRelation) }
}
