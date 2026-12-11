import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const gallium: ContentSeed = {
  symbol: "Ga",
  summary:
    "알루미나 정제의 부산물로 나오며 화합물 반도체(GaAs·GaN)와 LED에 쓰는 금속. 1차 생산의 99%가 중국이다",
  priceDrivers: [
    "중국 수출 통제: 2023년 8월 수출 허가제, 2024년 12월 대미 수출 금지, 2025년 11월 1년간 금지 해제(USGS)",
    "부산물 공급: 보크사이트·아연을 제련할 때만 나와 갈륨 값만 보고 생산을 늘리기 어렵다",
    "화합물 반도체 수요: 통신·국방용 GaAs·GaN 칩과 LED",
    "중국 밖 신규 생산: 호주·캐나다·한국 등에서 회수 사업이 추진 중이다",
  ],
  production: {
    // 2025년 추정치는 국가 합이 반올림한 세계 합계를 넘어 2024년 실적을 쓴다.
    year: 2024,
    basis: "1차 저순도 갈륨 생산",
    unit: "kg",
    worldTotal: 848_000,
    countries: [
      ["CN", 839_000],
      ["RU", 6_000],
      ["JP", 3_000],
    ],
  },
  usage: {
    year: 2025,
    // USGS는 미국 소비만 나눈다: 집적회로 73%, 광전자 소자(LED·레이저·광검출기·태양전지) 26%.
    shares: { electronics: 73, optoelectronics: 26 },
  },
  exposures: [
    {
      stock: S.qorvo,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "GaAs·GaN 기반 무선통신(RF) 반도체를 만든다. 갈륨은 웨이퍼 원료지만 칩 원가에서 차지하는 몫은 크지 않다",
    },
    {
      stock: S.rfhic,
      relation: "consumer",
      intensity: "medium",
      rationale: "GaN 트랜지스터·전력증폭기를 만드는 국내 화합물 반도체 기업",
    },
    {
      stock: S.seoulSemiconductor,
      relation: "consumer",
      intensity: "medium",
      rationale: "질화갈륨(GaN) 기반 LED 칩·패키지를 만든다",
    },
    {
      stock: STOCKS.alcoa,
      relation: "producer",
      intensity: "low",
      rationale:
        "호주 Wagerup 알루미나 정제소에 미국·일본·호주 정부와 갈륨 회수 공장을 짓는다(2026년 착공). 아직 생산 전이고 매출은 알루미늄·알루미나가 대부분이다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Gallium — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-gallium.pdf",
    "Alcoa 갈륨 사업: Alcoa, Gallium Project Factsheet — https://www.alcoa.com/australia/en/pdf/Gallium-Project-Factsheet.pdf",
  ],
}
