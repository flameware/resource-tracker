import type { Intensity, Market, ProductType, Relation } from "../../schema"
import type { IndustrySlug } from "./industries"

export type StockSeed = {
  market: Market
  ticker: string
  name: string
  productType: ProductType
}

export type ExposureSeed = {
  stock: StockSeed
  relation: Relation
  intensity: Intensity
  rationale: string
}

// 출처 표의 생산량을 그대로 적고 비중(%)은 시드가 계산한다. 출처 숫자와 diff로 대조하려는 것이다.
export type ProductionSeed = {
  year: number
  basis: string
  unit: string
  worldTotal: number
  countries: readonly (readonly [string, number])[]
}

export type UsageSeed = {
  year: number
  shares: Partial<Record<IndustrySlug, number>>
}

// 원소는 원소 기호로, 기호가 없는 비원소 자원은 slug로 가리킨다.
export type ResourceRef =
  { symbol: string; slug?: never } | { slug: string; symbol?: never }

export type ContentSeed = ResourceRef & {
  summary: string
  priceDrivers: readonly string[]
  production: ProductionSeed
  usage: UsageSeed
  exposures: readonly ExposureSeed[]
  sources: readonly string[]
}
