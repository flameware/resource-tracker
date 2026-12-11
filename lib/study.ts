import {
  INTENSITIES,
  MARKETS,
  RELATIONS,
  type Intensity,
  type Market,
  type ProductType,
  type Relation,
  type ReviewStatus,
} from "@/db/schema"

export const MARKET_LABEL: Record<Market, string> = { KR: "한국", US: "미국" }

export const RELATION_LABEL: Record<Relation, string> = {
  producer: "생산자",
  consumer: "소비자",
  tracker: "추종 상품",
}

export const INTENSITY_LABEL: Record<Intensity, string> = {
  high: "상",
  medium: "중",
  low: "하",
}

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  stock: "주식",
  etf: "ETF",
  etn: "ETN",
}

export type ExposureItem = {
  market: Market
  ticker: string
  name: string
  productType: ProductType
  relation: Relation
  intensity: Intensity
  rationale: string
  reviewStatus: ReviewStatus
}

export type ExposureGroup = {
  market: Market
  label: string
  relations: {
    relation: Relation
    label: string
    exposures: ExposureItem[]
  }[]
}

export function groupExposures(
  items: readonly ExposureItem[]
): ExposureGroup[] {
  const byIntensity = (a: ExposureItem, b: ExposureItem) =>
    INTENSITIES.indexOf(a.intensity) - INTENSITIES.indexOf(b.intensity) ||
    a.name.localeCompare(b.name, "ko")

  return MARKETS.map((market) => ({
    market,
    label: MARKET_LABEL[market],
    relations: RELATIONS.map((relation) => ({
      relation,
      label: RELATION_LABEL[relation],
      exposures: items
        .filter((e) => e.market === market && e.relation === relation)
        .sort(byIntensity),
    })).filter((r) => r.exposures.length > 0),
  })).filter((g) => g.relations.length > 0)
}

export type ShareRow = { label: string; share: number; rest?: true }

// 비중은 소수 첫째 자리까지 적는다. 그보다 작은 차이는 반올림 오차로 보고 '기타'를 만들지 않는다.
const SHARE_EPSILON = 0.05

export function sharesWithRest(rows: readonly ShareRow[]): ShareRow[] {
  const sorted = [...rows].sort((a, b) => b.share - a.share)
  const total = sorted.reduce((sum, r) => sum + r.share, 0)
  const rest = Math.round((100 - total) * 10) / 10
  if (rest < SHARE_EPSILON) return sorted
  return [...sorted, { label: "기타", share: rest, rest: true }]
}

export function formatShare(share: number): string {
  return `${share.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}%`
}

// CLDR 한국어 이름 중 국내 기사·통계에서 쓰지 않는 표기를 바꾼다.
const COUNTRY_NAME_OVERRIDES: Record<string, string> = {
  AU: "호주",
  CD: "콩고민주공화국",
  CG: "콩고공화국",
  KR: "한국",
  KP: "북한",
}

const regionNames = new Intl.DisplayNames(["ko"], {
  type: "region",
  fallback: "code",
})

export function countryName(code: string): string {
  return COUNTRY_NAME_OVERRIDES[code] ?? regionNames.of(code) ?? code
}

// Yahoo Finance는 클래스 주식의 '.'을 '-'로 쓴다.
export function quoteUrl(market: Market, ticker: string): string {
  const code = encodeURIComponent(ticker)
  return market === "KR"
    ? `https://finance.naver.com/item/main.naver?code=${code}`
    : `https://finance.yahoo.com/quote/${code.replaceAll(".", "-")}`
}
