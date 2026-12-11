import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const palladium: ContentSeed = {
  symbol: "Pd",
  summary:
    "가솔린차 배기가스 촉매에 대부분 쓰는 백금족 금속. 러시아와 남아프리카공화국이 광산 생산의 약 80%를 낸다(2024년)",
  priceDrivers: [
    "러시아·남아프리카공화국 광산 공급: 2025년 남아공은 전력난·심부 채굴 비용으로, 러시아는 품위 하락으로 생산이 줄었다(USGS)",
    "가솔린·하이브리드차 생산과 전기차 전환 속도",
    "폐촉매 재활용: 2025년 공급의 약 3분의 1이 재활용에서 나왔다(Johnson Matthey)",
    "백금과의 대체: 값이 싼 쪽으로 촉매 배합이 옮겨 간다",
  ],
  production: {
    // USGS MCS 2026 표의 2025년 추정치는 국가 합이 반올림한 세계 합계를 넘어 2024년 실적을 쓴다.
    year: 2024,
    basis: "광산 생산",
    unit: "kg",
    worldTotal: 217_000,
    countries: [
      ["RU", 89_000],
      ["ZA", 82_600],
      ["CA", 17_000],
      ["ZW", 15_200],
      ["US", 10_200],
    ],
  },
  usage: {
    // Johnson Matthey 2025년 총수요 315.3t 대비 비중. 치과·의료(1.6%), 고정 배출원 촉매(1.3%), 기타는 넣지 않는다.
    year: 2025,
    shares: {
      autocatalysts: 81.2,
      electronics: 5.3,
      chemicals: 5.1,
      investment: 3.8,
      jewelry: 0.8,
    },
  },
  exposures: [
    {
      stock: S.pall,
      relation: "tracker",
      intensity: "high",
      rationale: "팔라듐 실물을 보관하며 팔라듐 현물 가격을 따라가는 ETF",
    },
    {
      stock: STOCKS.sibanyeStillwater,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 몬태나(Stillwater)와 남아공에서 백금족 금속을 캔다. 미국 유일의 팔라듐·백금 광산 운영사",
    },
    {
      stock: STOCKS.hyundaiMotor,
      relation: "consumer",
      intensity: "low",
      rationale:
        "가솔린·하이브리드차 배기가스 촉매에 팔라듐을 쓰지만 차 원가에서 차지하는 몫은 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Platinum-group metals — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-platinum-group.pdf",
    "용도 비중·재활용: Johnson Matthey, PGM market report May 2026, Palladium supply and demand: Tonnes — https://matthey.com/pgm-market-research",
  ],
}
