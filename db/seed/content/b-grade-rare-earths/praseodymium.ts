import type { ContentSeed } from "../types"
import {
  MAGNET_RARE_EARTH_USAGE,
  NDPR_EXPOSURES,
  NDPR_SOURCES,
  RARE_EARTH_MINE_PRODUCTION,
} from "./shared"

export const praseodymium: ContentSeed = {
  symbol: "Pr",
  summary:
    "네오디뮴과 섞어(NdPr) 영구자석에 쓰는 경희토류. 채굴은 중국이 약 70%, 분리·정제는 90% 이상을 차지한다",
  priceDrivers: [
    "네오디뮴과 한 몸: NdPr 산화물로 분리·거래돼 값이 함께 움직인다(2025년 평균 Pr 74, Nd 73달러/kg, USGS). 차트는 네오디뮴과 같은 한국의 금속 영구자석 수입 단가다(관세청)",
    "중국 공급 집중: 2025년 광산 생산의 69%(USGS), 2024년 정제의 90% 이상(IEA)을 중국이 맡는다",
    "중국의 채굴·제련 쿼터와 수출 통제 정책",
    "영구자석 수요: 2024년 자석용 희토류 수요의 60%가 영구자석이고 전기차·풍력이 늘린다(IEA)",
    "중국 밖 공급망 지원: 미 국방부의 NdPr 최저가격 kg당 110달러(10년) 약정(2025-07)",
  ],
  production: RARE_EARTH_MINE_PRODUCTION,
  usage: MAGNET_RARE_EARTH_USAGE,
  exposures: NDPR_EXPOSURES,
  sources: NDPR_SOURCES,
}
