import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const rhodium: ContentSeed = {
  symbol: "Rh",
  summary:
    "가솔린차 촉매에서 질소산화물을 없애는 백금족 금속. 세계 시장이 연 30여 t으로 작고 남아프리카공화국이 1차 공급의 80%를 낸다",
  priceDrivers: [
    "남아프리카공화국 광산 공급: 백금 광산의 부산물이라 전력난·심부 채굴 비용으로 백금족 생산이 줄면 함께 준다(USGS)",
    "시장이 작다: 2025년 총수요가 33.1t뿐이라 작은 수급 변화에도 값이 크게 움직인다(Johnson Matthey)",
    "가솔린차 배기 규제와 생산: 수요의 80% 이상이 삼원촉매다",
    "하드디스크·화학 촉매 수요: 2025년 값이 24% 오른 이유로 꼽혔다(USGS)",
  ],
  production: {
    // USGS는 로듐 국가별 생산을 내지 않아 Johnson Matthey 1차 공급 표를 쓴다. 북미(0.5t)는 국가로 나뉘지 않아 뺀다.
    year: 2025,
    basis: "1차(광산) 공급(Johnson Matthey 추정)",
    unit: "t",
    worldTotal: 21.8,
    countries: [
      ["ZA", 17.6],
      ["RU", 2.1],
      ["ZW", 1.4],
    ],
  },
  usage: {
    // Johnson Matthey 2025년 총수요 33.1t 대비 비중. 기타(0.8t)는 넣지 않는다.
    year: 2025,
    shares: {
      autocatalysts: 84.6,
      chemicals: 8.5,
      "ceramics-glass": 3.6,
      electronics: 0.9,
    },
  },
  exposures: [
    {
      stock: STOCKS.sibanyeStillwater,
      relation: "producer",
      intensity: "high",
      rationale:
        "남아공 백금족 광산에서 백금·팔라듐과 함께 로듐을 캔다. 로듐만 따라가는 상장 ETF가 미국·한국에 없어 생산 기업이 가장 직접적인 노출이다",
    },
    {
      stock: STOCKS.hyundaiMotor,
      relation: "consumer",
      intensity: "low",
      rationale:
        "가솔린차 삼원촉매에 로듐을 쓰지만 차 원가에서 차지하는 몫은 작다",
    },
    {
      stock: S.corning,
      relation: "consumer",
      intensity: "low",
      rationale:
        "생산 설비 일부를 귀금속으로 만들어 보유한다(10-K). 유리 제조 설비에는 백금·로듐 합금을 쓰지만 회사가 금속별 양을 밝히지 않아 노출은 낮게 잡는다",
    },
  ],
  sources: [
    "Johnson Matthey, PGM market report May 2026, Rhodium supply and demand: Tonnes — https://matthey.com/pgm-market-research",
    "USGS, Mineral Commodity Summaries 2026: Platinum-group metals — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-platinum-group.pdf",
    "Corning 귀금속 설비: Corning, Form 10-K — https://www.corning.com/media/worldwide/global/documents/corning_10-k_2025.pdf",
  ],
}
