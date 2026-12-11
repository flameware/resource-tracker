/**
 * 공부 콘텐츠 시드 파일(`db/seed/content/<slug>.ts`)의 모양. 용어는 GLOSSARY.md를 따른다.
 *
 * 생산국 비중은 출처 표의 생산량을 그대로 적고 비중(%)은 시드가 계산한다. 출처 숫자와 diff로
 * 바로 대조할 수 있게 하려는 것이다.
 */
import type { Intensity, Market, ProductType, Relation } from "../../schema"
import type { IndustrySlug } from "./industries"

export type StockSeed = {
  market: Market
  /** KR은 6자리 KRX 코드, US는 거래소 티커. */
  ticker: string
  name: string
  productType: ProductType
}

export type ExposureSeed = {
  stock: StockSeed
  relation: Relation
  intensity: Intensity
  /** 근거 메모. 노출마다 반드시 쓴다. */
  rationale: string
}

export type ProductionSeed = {
  year: number
  /** 무엇의 생산량인지(대리 가격 자원은 광석·화합물 기준). */
  basis: string
  unit: string
  worldTotal: number
  /** ISO 3166-1 alpha-2 국가 코드와 생산량. 상위 국가만 적는다. */
  countries: readonly (readonly [string, number])[]
}

export type UsageSeed = {
  year: number
  /** 산업 slug와 비중(%). */
  shares: Partial<Record<IndustrySlug, number>>
}

export type ContentSeed = {
  symbol: string
  /** 한 줄 요약. */
  summary: string
  /** 가격 요인 3~5개. DB에는 줄바꿈으로 이어 한 칸에 넣는다. */
  priceDrivers: readonly string[]
  production: ProductionSeed
  usage: UsageSeed
  exposures: readonly ExposureSeed[]
  /** 이 파일이 참고한 출처. DB에는 넣지 않는다. */
  sources: readonly string[]
}
