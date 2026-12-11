import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const phosphorus: ContentSeed = {
  symbol: "P",
  summary: "인산 비료의 원료. 가격은 인광석 시세로 본다",
  priceDrivers: [
    "곡물 가격과 비료 수요",
    "중국의 인산 비료 수출 제한",
    "모로코(OCP)의 공급: 세계 매장량의 3분의 2 이상이 모로코에 있다",
    "황·암모니아 등 인산 비료 부원료 가격",
  ],
  production: {
    year: 2025,
    basis: "인광석 광산 생산(판매 가능 광석)",
    unit: "천 t",
    worldTotal: 250_000,
    countries: [
      ["CN", 110_000],
      ["MA", 36_000],
      ["US", 20_000],
      ["RU", 14_000],
      ["JO", 12_000],
    ],
  },
  usage: {
    // 세계 통계를 찾지 못해 미국 수치를 쓴다: 미국 인광석의 95% 이상이 비료·사료용 인산 원료로 간다.
    year: 2025,
    shares: { fertilizer: 95 },
  },
  exposures: [
    {
      stock: STOCKS.mosaic,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 플로리다·브라질에서 인광석을 캐 인산 비료를 만드는 최대 생산 기업",
    },
    {
      stock: STOCKS.icl,
      relation: "producer",
      intensity: "medium",
      rationale:
        "이스라엘 네게브 사막에서 인광석을 캐 인산 비료·특수 인산염을 만든다",
    },
    {
      stock: STOCKS.nutrien,
      relation: "producer",
      intensity: "low",
      rationale:
        "미국에서 인산 비료를 생산하지만 포타시·질소 비료 비중이 훨씬 크다",
    },
    {
      stock: STOCKS.namhaeChemical,
      relation: "consumer",
      intensity: "medium",
      rationale: "인광석을 수입해 인산과 복합비료를 만든다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Phosphate rock — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-phosphate.pdf",
    "용도 비중: 같은 자료의 미국 수치(인광석의 95% 이상이 비료·사료용 인산 원료). 세계 통계는 찾지 못했다",
  ],
}
