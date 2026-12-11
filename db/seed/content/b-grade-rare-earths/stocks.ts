import type { StockSeed } from "../types"

// 희토류(#46) 노출에 쓰는 종목. 다른 자원 그룹과 파일을 나눠 동시 작업 충돌을 줄인다.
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

export const RARE_EARTH_STOCKS = {
  plusRareEarth: kr("415920", "PLUS 글로벌희토류&전략자원생산기업", "etf"),
  novatech: kr("285490", "노바텍"),
  poscoInternational: kr("047050", "포스코인터내셔널"),

  mpMaterials: us("MP", "MP Materials Corp."),
  energyFuels: us("UUUU", "Energy Fuels Inc."),
  usaRareEarth: us("USAR", "USA Rare Earth, Inc."),
  remx: us("REMX", "VanEck Rare Earth and Strategic Metals ETF", "etf"),
} as const
