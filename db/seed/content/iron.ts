import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const iron: ContentSeed = {
  symbol: "Fe",
  summary: "철강의 원료. 가격은 철광석(Fe 62%) 시세로 본다",
  priceDrivers: [
    "중국 조강 생산: 세계 철광석 해상 물동량의 대부분을 중국이 사들인다",
    "중국 부동산·인프라 경기",
    "호주·브라질 대형 광산의 출하량과 날씨",
    "기니 시만두 등 신규 광산 가동",
  ],
  production: {
    year: 2025,
    basis: "철광석 광산 생산(사용 가능 광석)",
    unit: "천 t",
    worldTotal: 2_600_000,
    countries: [
      ["AU", 980_000],
      ["BR", 420_000],
      ["IN", 310_000],
      ["CN", 290_000],
      ["IR", 93_000],
    ],
  },
  usage: {
    year: 2025,
    shares: { steel: 98, other: 2 },
  },
  exposures: [
    {
      stock: STOCKS.vale,
      relation: "producer",
      intensity: "high",
      rationale:
        "브라질의 세계 최대급 철광석 생산 기업. 매출 대부분이 철광석이다",
    },
    {
      stock: STOCKS.rioTinto,
      relation: "producer",
      intensity: "high",
      rationale:
        "호주 필바라에서 철광석을 캐며 이익의 절반 이상이 철광석에서 나온다",
    },
    {
      stock: STOCKS.bhp,
      relation: "producer",
      intensity: "medium",
      rationale: "호주 철광석이 최대 사업이지만 구리 비중도 커지고 있다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "high",
      rationale:
        "자회사 포스코가 고로로 쇳물을 만든다. 철광석은 제철 원가의 가장 큰 항목이다",
    },
    {
      stock: STOCKS.hyundaiSteel,
      relation: "consumer",
      intensity: "high",
      rationale:
        "당진 고로에서 철광석을 원료로 쓴다. 원료값 상승을 판매가에 넘기는 데 시차가 있다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Iron ore — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-iron-ore.pdf",
    "용도 비중: USGS Iron Ore Statistics and Information(철광석의 98%가 제철용) — https://www.usgs.gov/centers/nmic/iron-ore-statistics-and-information",
  ],
}
