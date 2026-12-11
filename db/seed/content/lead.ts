import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const lead: ContentSeed = {
  symbol: "Pb",
  summary: "대부분 자동차 시동용 납축전지에 쓰이고, 재활용 비중이 높은 금속",
  priceDrivers: [
    "납축전지 수요: 자동차 대수와 교체 주기, 데이터센터·통신 비상전원",
    "재활용 납 공급: 폐배터리에서 회수한 납이 공급의 큰 몫을 차지한다",
    "중국 광산·제련 생산과 환경 규제",
    "아연 광산 생산: 납은 주로 아연 광석에서 함께 나온다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(납 함량)",
    unit: "천 t",
    worldTotal: 4_500,
    countries: [
      ["CN", 1_900],
      ["AU", 480],
      ["PE", 290],
      ["US", 280],
      ["RU", 260],
    ],
  },
  usage: {
    year: 2022,
    shares: { batteries: 86, other: 14 },
  },
  exposures: [
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "medium",
      rationale:
        "아연과 함께 납을 제련해 판다. 납은 아연 다음가는 주력 제품이다",
    },
    {
      stock: STOCKS.sebangBattery,
      relation: "consumer",
      intensity: "high",
      rationale: "로케트 브랜드 납축전지를 만든다. 납이 원가의 가장 큰 몫이다",
    },
    {
      stock: STOCKS.enersys,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "지게차·통신·데이터센터용 산업 배터리를 만든다. 주력이 납축전지라 납값이 원가를 좌우한다",
    },
    {
      stock: STOCKS.nexa,
      relation: "producer",
      intensity: "low",
      rationale: "페루·브라질의 아연 광산에서 납 정광을 부산물로 생산한다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Lead — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-lead.pdf",
    "용도 비중: ILZSG 통계(Statista 요약, 원자료 미확인) — https://statista.com/statistics/891778/distribution-of-global-lead-consumption-by-end-use",
  ],
}
