import type { ContentSeed } from "../types"
import {
  HEAVY_EXPOSURES,
  HEAVY_RARE_EARTH_SOURCES,
  MAGNET_RARE_EARTH_USAGE,
  RARE_EARTH_MINE_PRODUCTION,
} from "./shared"

export const terbium: ContentSeed = {
  symbol: "Tb",
  summary:
    "디스프로슘처럼 네오디뮴 자석의 내열성을 높이는 중희토류. USGS 희토류 가격표에서 가장 비싸다(2025년 평균 1,010달러/kg)",
  priceDrivers: [
    "중국 수출 통제: 2025년 4월부터 Tb·Dy 등 7종이 수출 허가 대상이다(USGS)",
    "미얀마 공급: 2024년 Dy·Tb 등 중희토류 채굴의 약 45%를 차지했고, 2024년 11월 반군이 광산 지역을 장악해 중국행 수출이 크게 줄었다(IEA). 생산국 표는 희토류 전체 광산 생산(REO) 기준이고, 중희토류만 나눈 국가별 통계는 없다",
    "분리·정제 집중: 2024년 자석용 희토류(Nd·Pr·Dy·Tb) 정제의 91%를 중국이 맡았다(IEA). 중희토류만 나눈 정제 비중은 없다",
    "중국 밖 분리 설비: 미국은 2021~24년 테르븀을 전량 중국에서 들여왔다. MP Materials·Energy Fuels 등의 분리 설비가 가동되면 공급이 넓어진다(USGS)",
    "전기차 모터·풍력 발전기용 고온 자석 수요(IEA)",
  ],
  production: RARE_EARTH_MINE_PRODUCTION,
  usage: MAGNET_RARE_EARTH_USAGE,
  exposures: HEAVY_EXPOSURES,
  sources: HEAVY_RARE_EARTH_SOURCES,
}
