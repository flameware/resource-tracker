import type { PriceSource } from "@/db/schema"

import { shiftMonth, type PricePoint } from "./change-rate"

export function formatChange(rate: number): string {
  const percent = (rate * 100).toFixed(1)
  if (Number(percent) === 0) return "0.0%"
  return rate > 0 ? `+${percent}%` : `−${percent.slice(1)}%`
}

export function formatUsd(value: number): string {
  const digits = value >= 1000 ? 0 : 2
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`
}

export function formatMonth(month: string): string {
  return `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`
}

export const CHART_RANGES = [
  { key: "1y", months: 12, label: "1년" },
  { key: "5y", months: 60, label: "5년" },
  { key: "all", months: null, label: "전체" },
] as const

export type ChartRange = (typeof CHART_RANGES)[number]["key"]

export function chartRange(
  points: readonly PricePoint[],
  range: ChartRange
): PricePoint[] {
  const months = CHART_RANGES.find((r) => r.key === range)!.months
  const last = points.at(-1)
  if (!last || months === null) return [...points]
  const from = shiftMonth(last.month, -months)
  return points.filter((p) => p.month >= from)
}

type Link = { name: string; url: string }
export type SourceCredit = { name: string; url?: string; license?: Link }

// 출처를 늘리면 여기 빠진 키가 타입 오류로 드러난다.
const PRICE_SOURCES: Record<
  PriceSource,
  { label: string; credit: SourceCredit }
> = {
  pink_sheet: {
    label: "Pink Sheet",
    credit: {
      name: "World Bank Commodity Price Data (The Pink Sheet)",
      url: "https://www.worldbank.org/en/research/commodity-markets",
      license: {
        name: "CC BY 4.0",
        url: "https://creativecommons.org/licenses/by/4.0/",
      },
    },
  },
  fred: {
    label: "FRED",
    credit: {
      name: "FRED, Federal Reserve Bank of St. Louis",
      url: "https://fred.stlouisfed.org/",
    },
  },
  imf: {
    label: "IMF",
    // 비상업적 사용은 "Source: International Monetary Fund, Primary Commodity Prices, <링크>" 표기로 허가된다.
    credit: {
      name: "International Monetary Fund, Primary Commodity Prices",
      url: "https://www.imf.org/en/research/commodity-prices",
    },
  },
  customs_kr: {
    label: "관세청",
    // 공공데이터포털 이용허락범위는 제한 없음이다.
    credit: {
      name: "관세청 수출입무역통계(공공데이터포털)",
      url: "https://www.data.go.kr/data/15100475/openapi.do",
    },
  },
}

export function sourceLabel(source: PriceSource): string {
  return PRICE_SOURCES[source].label
}

/** 자동 수집 출처면 그 표기, 아니면(수동 입력의 출처 문구) 문구 그대로. */
export function priceSourceCredit(source: string): SourceCredit {
  return Object.hasOwn(PRICE_SOURCES, source)
    ? PRICE_SOURCES[source as PriceSource].credit
    : { name: source }
}

export const ANNUAL_AVERAGE = "연평균"

// 관세청 수입 단가는 그 달까지 3개월 수입금액 합 ÷ 수입량 합이다.
const CUSTOMS_KR_BASIS = "3개월 수입 단가"

export type PriceBasis =
  typeof ANNUAL_AVERAGE | "월평균" | typeof CUSTOMS_KR_BASIS

export function priceBasis(source: string): PriceBasis {
  if (source === "customs_kr") return CUSTOMS_KR_BASIS
  return source.includes(ANNUAL_AVERAGE) ? ANNUAL_AVERAGE : "월평균"
}

/** 차트 제목. "월평균 가격"처럼 쓰되, 이미 "단가"로 끝나면 "가격"을 붙이지 않는다. */
export function basisCaption(basis: PriceBasis): string {
  return basis.endsWith("단가") ? basis : `${basis} 가격`
}
