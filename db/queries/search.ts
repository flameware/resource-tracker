import { asc } from "drizzle-orm"

import type { SearchCatalog } from "@/lib/search"

import { getDb, type Db } from "../index"
import { resources, stocks } from "../schema"

export async function listSearchCatalog(
  db: Db = getDb()
): Promise<SearchCatalog> {
  const [resourceRows, stockRows] = await Promise.all([
    db
      .select({
        slug: resources.slug,
        nameKo: resources.nameKo,
        nameEn: resources.nameEn,
        symbol: resources.symbol,
      })
      .from(resources)
      .orderBy(asc(resources.id)),
    db
      .select({
        market: stocks.market,
        ticker: stocks.ticker,
        name: stocks.name,
        productType: stocks.productType,
      })
      .from(stocks)
      .orderBy(asc(stocks.market), asc(stocks.ticker)),
  ])
  return { resources: resourceRows, stocks: stockRows }
}
