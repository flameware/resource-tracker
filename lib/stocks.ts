import {
  MARKETS,
  RELATIONS,
  type Market,
  type ProductType,
  type Relation,
} from "@/db/schema"

export type StockListItem = {
  market: Market
  ticker: string
  name: string
  productType: ProductType
  exposures: {
    resource: { slug: string; nameKo: string }
    relation: Relation
  }[]
}

// 상품 유형 필터는 주식과 ETF/ETN 두 갈래다.
export const STOCK_TYPE_FILTERS = ["stock", "etp"] as const
export type StockTypeFilter = (typeof STOCK_TYPE_FILTERS)[number]

export type StockFilter = {
  market?: Market
  type?: StockTypeFilter
  relation?: Relation
  resource?: string
}

function typeOf(productType: ProductType): StockTypeFilter {
  return productType === "stock" ? "stock" : "etp"
}

export function filterStocks(
  items: readonly StockListItem[],
  filter: StockFilter
): StockListItem[] {
  const { market, type, relation, resource } = filter
  return items.filter(
    (s) =>
      (!market || s.market === market) &&
      (!type || typeOf(s.productType) === type) &&
      (!(relation || resource) ||
        s.exposures.some(
          (e) =>
            (!relation || e.relation === relation) &&
            (!resource || e.resource.slug === resource)
        ))
  )
}

function oneOf<T extends string>(
  values: readonly T[],
  value: string | null
): T | undefined {
  return values.find((v) => v === value)
}

export function parseStockFilter(params: URLSearchParams): StockFilter {
  const filter: StockFilter = {
    market: oneOf(MARKETS, params.get("market")),
    type: oneOf(STOCK_TYPE_FILTERS, params.get("type")),
    relation: oneOf(RELATIONS, params.get("relation")),
    resource: params.get("resource") || undefined,
  }
  return Object.fromEntries(
    Object.entries(filter).filter(([, v]) => v !== undefined)
  )
}

export function stocksHref(filter: StockFilter): string {
  const params = new URLSearchParams()
  for (const key of ["market", "type", "relation", "resource"] as const) {
    const value = filter[key]
    if (value) params.set(key, value)
  }
  const query = params.toString()
  return query ? `/stocks?${query}` : "/stocks"
}

export function stockDetailHref(market: Market, ticker: string): string {
  return `/stocks/${market.toLowerCase()}/${encodeURIComponent(ticker)}`
}

export function parseMarketSegment(segment: string): Market | undefined {
  return oneOf(MARKETS, segment.toUpperCase())
}
