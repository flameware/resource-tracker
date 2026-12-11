import type { StockSeed } from "../types"

// 기술·합금·백금족 금속(#47) 노출에 쓰는 새 종목. 이미 ../stocks.ts에 있는 종목은 그쪽을 쓴다.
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

export const TECH_ALLOY_PGM_STOCKS = {
  seoulSemiconductor: kr("046890", "서울반도체"),
  rfhic: kr("218410", "RFHIC"),
  ociHoldings: kr("010060", "OCI홀딩스"),
  kcc: kr("002380", "KCC"),
  seahBestee: kr("001430", "세아베스틸지주"),
  yg1: kr("019210", "와이지-원"),

  qorvo: us("QRVO", "Qorvo, Inc."),
  ferroglobe: us("GSM", "Ferroglobe PLC"),
  daqo: us("DQ", "Daqo New Energy Corp."),
  centerra: us("CGAU", "Centerra Gold Inc."),
  almonty: us("ALM", "Almonty Industries Inc."),
  kennametal: us("KMT", "Kennametal Inc."),
  pall: us("PALL", "abrdn Physical Palladium Shares ETF", "etf"),
  corning: us("GLW", "Corning Incorporated"),
} as const
