import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const dap: ContentSeed = {
  slug: "dap",
  summary: "질소와 인을 함께 주는 대표 인산 비료. 가격은 DAP 현물 시세로 본다",
  priceDrivers: [
    "중국의 인산 비료 수출 쿼터",
    "인광석·암모니아·황 등 원료 가격",
    "인도·브라질의 수입 수요와 곡물 가격",
    "모로코(OCP) 등 대형 생산자의 증설",
  ],
  production: {
    // DAP 단일 품목의 국가별 생산은 중국·미국이 빠진 채로만 공개돼 인산 비료 전체로 본다.
    year: 2024,
    basis: "인산 비료 생산(P2O5 환산, DAP 포함 전체)",
    unit: "천 t P2O5",
    worldTotal: 47_039,
    countries: [
      ["CN", 13_217],
      ["MA", 6_200],
      ["IN", 5_099],
      ["RU", 5_084],
      ["US", 5_062],
    ],
  },
  usage: {
    // 세계 통계를 찾지 못해 미국 인광석 수치를 쓴다: 95% 이상이 인산암모늄 비료·사료용 인산 원료로 간다.
    year: 2025,
    shares: { fertilizer: 95 },
  },
  exposures: [
    {
      stock: STOCKS.mosaic,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 플로리다에서 인광석을 캐 DAP·MAP를 만드는 북미 최대 인산 비료 기업",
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
      rationale:
        "인광석을 수입해 인산과 복합비료를 만든다. DAP 국제 시세가 원가와 판매가에 함께 반영된다",
    },
    {
      stock: STOCKS.chobi,
      relation: "consumer",
      intensity: "low",
      rationale: "원예·작물용 비료를 만든다. 인산 원료를 수입에 의존한다",
    },
  ],
  sources: [
    "FAO, FAOSTAT Fertilizers by Nutrient(2026 판): Nutrient phosphate P2O5 (total) 생산 — https://www.fao.org/faostat/en/#data/RFN",
    "용도 비중: USGS, Mineral Commodity Summaries 2026: Phosphate rock의 미국 수치 — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-phosphate.pdf",
  ],
}
