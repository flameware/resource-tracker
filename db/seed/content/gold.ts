import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const gold: ContentSeed = {
  symbol: "Au",
  summary: "산업 수요보다 투자·보유 수요가 가격을 정하는 대표 안전자산",
  priceDrivers: [
    "미국 실질금리: 이자가 없는 금은 실질금리가 내리면 매력이 커진다",
    "달러 가치",
    "각국 중앙은행 매입",
    "금 ETF 자금 흐름과 지정학 위기",
  ],
  production: {
    year: 2025,
    basis: "광산 생산",
    unit: "t",
    worldTotal: 3_300,
    countries: [
      ["CN", 380],
      ["RU", 310],
      ["AU", 280],
      ["CA", 200],
      ["US", 160],
    ],
  },
  usage: {
    year: 2025,
    shares: {
      investment: 43.5,
      jewelry: 32.7,
      "central-banks": 17.3,
      electronics: 6.5,
    },
  },
  exposures: [
    {
      stock: STOCKS.aceGold,
      relation: "tracker",
      intensity: "high",
      rationale:
        "KRX 금시장 현물 가격을 따라가는 ETF. 원화로 환산된 금값을 따른다",
    },
    {
      stock: STOCKS.kodexGoldFutures,
      relation: "tracker",
      intensity: "high",
      rationale:
        "COMEX 금 선물을 따라가는 ETF. 환헤지형(H)이라 달러 금값을 그대로 따른다",
    },
    {
      stock: STOCKS.gld,
      relation: "tracker",
      intensity: "high",
      rationale: "금괴를 보관하며 금 현물 가격을 따라가는 세계 최대 금 ETF",
    },
    {
      stock: STOCKS.newmont,
      relation: "producer",
      intensity: "high",
      rationale:
        "세계 최대 금 광산 기업. 원가가 고정돼 있어 금값 변화가 이익에 크게 반영된다",
    },
    {
      stock: STOCKS.gdx,
      relation: "producer",
      intensity: "high",
      rationale:
        "금 광산 기업을 모은 ETF. 금값보다 더 크게 움직이는 경향이 있다",
    },
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "low",
      rationale: "아연·납 제련 과정에서 금을 부산물로 회수해 판다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Gold — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-gold.pdf",
    "용도 비중: World Gold Council, Gold Demand Trends Full Year 2025(투자는 골드바·코인 27.5%와 ETF 16.0%의 합) — https://www.gold.org/goldhub/research/gold-demand-trends/gold-demand-trends-full-year-2025",
  ],
}
