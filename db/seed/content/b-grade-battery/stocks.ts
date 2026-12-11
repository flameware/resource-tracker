import type { StockSeed } from "../types"

// 배터리·경량 금속(#45) 노출에 쓰는 종목 중 stocks.ts에 없는 것. 다른 그룹과 파일을 나눠 충돌을 줄인다.
// 상장 확인(2026-12-11): KR은 네이버증권, US는 Yahoo Finance 시세로 확인했다.
// 이름은 각 시세 화면의 정식 이름을 따른다.
const kr = (
  ticker: string,
  name: string,
  productType: StockSeed["productType"] = "stock"
) => ({ market: "KR", ticker, name, productType }) as const satisfies StockSeed
const us = (
  ticker: string,
  name: string,
  productType: StockSeed["productType"] = "stock"
) => ({ market: "US", ticker, name, productType }) as const satisfies StockSeed

export const BATTERY_STOCKS = {
  lgEnergySolution: kr("373220", "LG에너지솔루션"),
  cosmoChemical: kr("005420", "코스모화학"),
  hallaCast: kr("125490", "한라캐스트"),

  albemarle: us("ALB", "Albemarle Corporation"),
  sqm: us("SQM", "Sociedad Química y Minera de Chile S.A."),
  lit: us("LIT", "Global X Lithium & Battery Tech ETF", "etf"),
  ati: us("ATI", "ATI Inc."),
  nucor: us("NUE", "Nucor Corporation"),
} as const
