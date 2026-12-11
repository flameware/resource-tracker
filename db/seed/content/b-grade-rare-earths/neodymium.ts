import type { ContentSeed } from "../types"
import {
  MAGNET_RARE_EARTH_USAGE,
  NDPR_EXPOSURES,
  RARE_EARTH_MINE_PRODUCTION,
  RARE_EARTH_SOURCES,
} from "./shared"

export const neodymium: ContentSeed = {
  symbol: "Nd",
  summary:
    "전기차 모터·풍력 발전기의 네오디뮴 자석 주원료. 채굴은 중국이 약 70%, 분리·정제는 90% 이상을 차지한다",
  priceDrivers: [
    "중국 공급 집중: 2025년 광산 생산의 69%(USGS), 2024년 정제의 90% 이상(IEA, 상위 3개국 97% 중 말레이시아 4%·미국 1%)을 중국이 맡는다",
    "중국의 채굴·제련 쿼터와 수출 통제: 2025년 10월 넓힌 통제는 11월 1년 유예됐다(USGS)",
    "영구자석 수요: 2024년 자석용 희토류 수요의 60%가 영구자석이고 전기차·풍력이 늘린다(IEA)",
    "중국 밖 공급망 지원: 미 국방부가 MP Materials의 NdPr에 kg당 110달러 최저가격을 10년 약정했다(2025-07)",
    "프라세오디뮴과 섞은 NdPr 산화물로 거래돼 두 원소 값이 함께 움직인다(2025년 평균 Nd 73, Pr 74달러/kg, USGS)",
  ],
  production: RARE_EARTH_MINE_PRODUCTION,
  usage: MAGNET_RARE_EARTH_USAGE,
  exposures: NDPR_EXPOSURES,
  sources: RARE_EARTH_SOURCES,
}
