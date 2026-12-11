import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const zinc: ContentSeed = {
  symbol: "Zn",
  summary: "강판을 녹슬지 않게 도금하는 데 주로 쓰는 금속",
  priceDrivers: [
    "중국 건설·인프라 경기: 아연도금 강판 수요",
    "광산 공급과 정광 제련 수수료(TC): 정광이 남으면 수수료가 오르고 제련소 마진이 좋아진다",
    "유럽 제련소 전력 비용",
    "자동차 생산",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(아연 함량)",
    unit: "천 t",
    worldTotal: 13_000,
    countries: [
      ["CN", 4_100],
      ["PE", 1_500],
      ["AU", 1_100],
      ["IN", 870],
      ["MX", 780],
    ],
  },
  usage: {
    year: 2016,
    shares: { plating: 60, "die-casting": 17, brass: 9, other: 14 },
  },
  exposures: [
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "high",
      rationale:
        "세계 최대급 아연 제련소. 아연 판매가 매출의 큰 몫이고 제련 수수료도 실적을 가른다",
    },
    {
      stock: STOCKS.youngpoong,
      relation: "producer",
      intensity: "high",
      rationale: "석포제련소에서 아연괴를 생산한다",
    },
    {
      stock: STOCKS.nexa,
      relation: "producer",
      intensity: "high",
      rationale: "페루·브라질에서 아연 광산과 제련소를 운영하는 아연 중심 기업",
    },
    {
      stock: STOCKS.poscoSteeleon,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "아연도금·컬러 강판을 만든다. 아연은 도금 원가의 주요 항목이다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Zinc — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-zinc.pdf",
    "용도 비중: International Zinc Association, ‘Zinc – Sustainable & Essential for Modern Life’(2017년 발행, 기준 연도 표기 없음) — https://galvanizeit.org/uploads/publications/Zinc_Sustainable_Material_IZA.pdf",
  ],
}
