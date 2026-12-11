import type { StockSeed } from "../types"

// 곡물·소프트(#36) 노출에 쓰는 종목. 다른 자원 그룹과 파일을 나눠 동시 작업 충돌을 줄인다.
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

export const GRAIN_SOFT_STOCKS = {
  kodexThreeAgri: kr("271060", "KODEX 3대농산물선물(H)", "etf"),
  miraeCornEtn: kr("520110", "미래에셋 옥수수 선물 ETN", "etn"),
  kodexSoybean: kr("138920", "KODEX 콩선물(H)", "etf"),
  daehanFlour: kr("001130", "대한제분"),
  sajoDongaone: kr("008040", "사조동아원"),
  cjCheiljedang: kr("097950", "CJ제일제당"),
  samyang: kr("145990", "삼양사"),
  daehanSugar: kr("001790", "대한제당"),
  daesang: kr("001680", "대상"),
  farmsco: kr("036580", "팜스코"),
  sempio: kr("248170", "샘표식품"),
  ottogi: kr("007310", "오뚜기"),
  dongsuh: kr("026960", "동서"),
  lotteWellfood: kr("280360", "롯데웰푸드"),
  orion: kr("271560", "오리온"),
  ilshinSpinning: kr("003200", "일신방직"),
  kyungbang: kr("000050", "경방"),
  hankookTire: kr("161390", "한국타이어앤테크놀로지"),
  kumhoTire: kr("073240", "금호타이어"),
  nexenTire: kr("002350", "넥센타이어"),

  weat: us("WEAT", "Teucrium Wheat Fund", "etf"),
  corn: us("CORN", "Teucrium Corn Fund", "etf"),
  soyb: us("SOYB", "Teucrium Soybean Fund", "etf"),
  cane: us("CANE", "Teucrium Sugar Fund", "etf"),
  dba: us("DBA", "Invesco DB Agriculture Fund", "etf"),
  ingredion: us("INGR", "Ingredion Incorporated"),
  bunge: us("BG", "Bunge Global SA"),
  abInbev: us("BUD", "Anheuser-Busch InBev SA/NV"),
  starbucks: us("SBUX", "Starbucks Corporation"),
  keurigDrPepper: us("KDP", "Keurig Dr Pepper Inc."),
  hershey: us("HSY", "The Hershey Company"),
  mondelez: us("MDLZ", "Mondelez International, Inc."),
  gildan: us("GIL", "Gildan Activewear Inc."),
  levi: us("LEVI", "Levi Strauss & Co."),
  goodyear: us("GT", "The Goodyear Tire & Rubber Company"),
} as const
