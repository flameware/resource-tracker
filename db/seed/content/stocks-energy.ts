import type { StockSeed } from "./types"

// 에너지·목재·비료 콘텐츠(#35)에서 처음 쓰는 종목. 다른 그룹과 같은 파일을 고치지 않도록 따로 둔다.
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

export const ENERGY_STOCKS = {
  sOil: kr("010950", "S-Oil"),
  skInnovation: kr("096770", "SK이노베이션"),
  kodexWti: kr("261220", "KODEX WTI원유선물(H)", "etf"),
  kogas: kr("036460", "한국가스공사"),
  dongwha: kr("025900", "동화기업"),
  moorimPnp: kr("009580", "무림P&P"),
  lotteFineChemical: kr("004000", "롯데정밀화학"),

  exxonMobil: us("XOM", "ExxonMobil Holdings Corporation"),
  uso: us("USO", "United States Oil Fund, LP", "etf"),
  eqt: us("EQT", "EQT Corporation"),
  ung: us("UNG", "United States Natural Gas Fund, LP", "etf"),
  peabody: us("BTU", "Peabody Energy Corporation"),
  coreNaturalResources: us("CNR", "Core Natural Resources, Inc."),
  weyerhaeuser: us("WY", "Weyerhaeuser Company"),
  woodEtf: us("WOOD", "iShares Global Timber & Forestry ETF", "etf"),
  cfIndustries: us("CF", "CF Industries Holdings, Inc."),
} as const
