import type { Market, ProductType } from "@/db/schema"
import { stockDetailHref } from "@/lib/stocks"

export type ResourceEntry = {
  slug: string
  nameKo: string
  nameEn: string
  symbol: string | null
}

export type StockEntry = {
  market: Market
  ticker: string
  name: string
  productType: ProductType
}

export type SearchCatalog = {
  resources: ResourceEntry[]
  stocks: StockEntry[]
}

export function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, "")
}

// 정확히 같으면 3, 앞이 같으면 2, 들어 있으면 1. 0은 맞지 않음.
function score(field: string, query: string, partial = true): number {
  const value = normalize(field)
  if (value === query) return 3
  if (value.startsWith(query)) return 2
  return partial && value.includes(query) ? 1 : 0
}

function rank<T>(entries: T[], scoreOf: (entry: T) => number): T[] {
  return entries
    .map((entry) => ({ entry, score: scoreOf(entry) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.entry)
}

export function search(catalog: SearchCatalog, query: string): SearchCatalog {
  const q = normalize(query)
  if (q === "") return { resources: [], stocks: [] }
  return {
    resources: rank(catalog.resources, (r) =>
      Math.max(
        score(r.nameKo, q),
        score(r.nameEn, q),
        // 기호는 한두 글자라 '들어 있음'까지 받으면 'u'가 Cu, Au, Lu를 모두 잡는다.
        r.symbol ? score(r.symbol, q, false) : 0
      )
    ),
    stocks: rank(catalog.stocks, (s) =>
      Math.max(score(s.ticker, q), score(s.name, q))
    ),
  }
}

export function resourceHref(resource: Pick<ResourceEntry, "slug">): string {
  return `/resources/${encodeURIComponent(resource.slug)}`
}

export function stockHref(
  stock: Pick<StockEntry, "market" | "ticker">
): string {
  return stockDetailHref(stock.market, stock.ticker)
}
