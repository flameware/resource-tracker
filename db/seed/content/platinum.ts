import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const platinum: ContentSeed = {
  symbol: "Pt",
  summary:
    "자동차 배기가스 촉매에 가장 많이 쓰고, 공급이 남아프리카공화국에 쏠린 귀금속",
  priceDrivers: [
    "남아프리카공화국 광산 공급: 전력난·노사 문제·홍수로 자주 차질을 빚는다",
    "디젤·하이브리드차 생산과 배기가스 규제",
    "중국의 장신구·투자 수요",
    "팔라듐과의 대체: 값이 싼 쪽으로 촉매 배합이 옮겨 간다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산",
    unit: "kg",
    worldTotal: 170_000,
    countries: [
      ["ZA", 120_000],
      ["RU", 20_000],
      ["ZW", 18_000],
      ["CA", 5_000],
    ],
  },
  usage: {
    year: 2025,
    shares: {
      autocatalysts: 36.6,
      jewelry: 26.4,
      industrial: 23.1,
      investment: 13.9,
    },
  },
  exposures: [
    {
      stock: STOCKS.pplt,
      relation: "tracker",
      intensity: "high",
      rationale: "백금 실물을 보관하며 백금 현물 가격을 따라가는 ETF",
    },
    {
      stock: STOCKS.sibanyeStillwater,
      relation: "producer",
      intensity: "high",
      rationale:
        "남아프리카공화국·미국에서 백금족 금속을 캐는 세계 최대급 생산 기업",
    },
    {
      stock: STOCKS.hyundaiMotor,
      relation: "consumer",
      intensity: "low",
      rationale:
        "배기가스 촉매와 수소연료전지(넥쏘)에 백금을 쓰지만 차 원가에서 차지하는 몫은 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Platinum-group metals — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-platinum-group.pdf",
    "용도 비중: WPIC, Platinum Quarterly Q4 2025 Table 1 — https://platinuminvestment.com/files/473350/PQ_Table_Q4_2025.pdf",
  ],
}
