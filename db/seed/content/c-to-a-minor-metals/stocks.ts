import { kr, us } from "../stock-seed"

// 인듐·안티몬·니오븀·게르마늄(#60) 노출에 쓰는 새 종목. 이미 있는 종목은 원래 파일의 것을 쓴다.
// 상장 확인(2026-12-11): KR은 네이버증권, US는 Yahoo Finance 시세로 확인했다.
// 이름은 각 시세 화면의 정식 이름을 따른다.
export const MINOR_METALS_STOCKS = {
  lgDisplay: kr("034220", "LG디스플레이"),
  taihanFiberoptics: kr("010170", "대한광통신"),

  coherent: us("COHR", "Coherent Corp."),
  lumentum: us("LITE", "Lumentum Holdings Inc."),
  usAntimony: us("UAMY", "United States Antimony Corporation"),
  perpetua: us("PPTA", "Perpetua Resources Corp."),
  niocorp: us("NB", "NioCorp Developments Ltd."),
} as const
