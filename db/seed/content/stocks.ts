/**
 * 노출에 쓰는 종목. 여러 자원 파일이 같은 종목을 쓰므로 한곳에 둔다.
 *
 * 상장 확인(2026-12-11): KR은 네이버증권(m.stock.naver.com, 거래 정지 아님), US는 Yahoo Finance
 * 시세(2026-12-10 체결)로 확인했다. 이름은 각 시세 화면의 정식 이름을 따른다.
 */
import type { StockSeed } from "./types"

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

export const STOCKS = {
  // ── 한국 ──
  joilAluminium: kr("018470", "조일알미늄"),
  samaAluminium: kr("006110", "삼아알미늄"),
  poongsan: kr("103140", "풍산"),
  taihanCable: kr("001440", "대한전선"),
  tigerCopper: kr("160580", "TIGER 구리실물", "etf"),
  koreaZinc: kr("010130", "고려아연"),
  youngpoong: kr("000670", "영풍"),
  sebangBattery: kr("004490", "세방전지"),
  duksanHiMetal: kr("077360", "덕산하이메탈"),
  mkElectron: kr("033160", "엠케이전자"),
  ecoproBm: kr("247540", "에코프로비엠"),
  poscoFutureM: kr("003670", "포스코퓨처엠"),
  lnf: kr("066970", "엘앤에프"),
  poscoHoldings: kr("005490", "POSCO홀딩스"),
  hyundaiSteel: kr("004020", "현대제철"),
  poscoSteeleon: kr("058430", "포스코스틸리온"),
  aceGold: kr("411060", "ACE KRX금현물", "etf"),
  kodexGoldFutures: kr("132030", "KODEX 골드선물(H)", "etf"),
  kodexSilverFutures: kr("144600", "KODEX 은선물(H)", "etf"),
  hanwhaSolutions: kr("009830", "한화솔루션"),
  hyundaiMotor: kr("005380", "현대차"),
  namhaeChemical: kr("025860", "남해화학"),
  chobi: kr("001550", "조비"),
  kepco: kr("015760", "한국전력"),

  // ── 미국 ──
  alcoa: us("AA", "Alcoa Corporation"),
  centuryAluminum: us("CENX", "Century Aluminum Company"),
  ball: us("BALL", "Ball Corporation"),
  freeport: us("FCX", "Freeport-McMoRan Inc."),
  southernCopper: us("SCCO", "Southern Copper Corporation"),
  cper: us("CPER", "United States Copper Index Fund, LP", "etf"),
  nexa: us("NEXA", "Nexa Resources S.A."),
  enersys: us("ENS", "EnerSys"),
  amkor: us("AMKR", "Amkor Technology, Inc."),
  vale: us("VALE", "Vale S.A."),
  newmont: us("NEM", "Newmont Corporation"),
  gld: us("GLD", "SPDR Gold Shares", "etf"),
  gdx: us("GDX", "VanEck Gold Miners ETF", "etf"),
  slv: us("SLV", "iShares Silver Trust", "etf"),
  panAmericanSilver: us("PAAS", "Pan American Silver Corp."),
  pplt: us("PPLT", "abrdn Physical Platinum Shares ETF", "etf"),
  sibanyeStillwater: us("SBSW", "Sibanye Stillwater Limited"),
  rioTinto: us("RIO", "Rio Tinto Group"),
  bhp: us("BHP", "BHP Group Limited"),
  nutrien: us("NTR", "Nutrien Ltd."),
  mosaic: us("MOS", "The Mosaic Company"),
  icl: us("ICL", "ICL Group Ltd"),
  cameco: us("CCJ", "Cameco Corporation"),
  urnm: us("URNM", "Sprott Uranium Miners ETF", "etf"),
} as const
