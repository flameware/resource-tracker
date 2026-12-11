import { STOCKS } from "./stocks"
import { ENERGY_STOCKS } from "./stocks-energy"
import type { ContentSeed } from "./types"

export const urea: ContentSeed = {
  slug: "urea",
  summary: "가장 많이 쓰는 질소 비료. 가격은 중동 FOB 요소 시세로 본다",
  priceDrivers: [
    "천연가스 가격: 암모니아·요소 생산 원가의 대부분을 차지한다",
    "중국의 요소 수출 제한과 인도의 수입 입찰",
    "곡물 가격과 북반구 파종기 비료 수요",
    "러시아·중동 공급과 해상 운임",
  ],
  production: {
    // 요소 단일 품목의 국가별 생산은 중국·미국이 빠진 채로만 공개돼 질소 비료 전체로 본다.
    year: 2024,
    basis: "질소 비료 생산(N 환산, 요소 포함 전체)",
    unit: "천 t N",
    worldTotal: 124_329,
    countries: [
      ["CN", 30_161],
      ["IN", 16_997],
      ["US", 13_816],
      ["RU", 12_403],
      ["ID", 3_964],
    ],
  },
  usage: {
    // 세계 통계를 찾지 못해 미국 암모니아 수치를 쓴다: 약 88%가 비료용이고 나머지는 화학·폭약·수지 원료다.
    year: 2025,
    shares: { fertilizer: 88, chemicals: 12 },
  },
  exposures: [
    {
      stock: ENERGY_STOCKS.cfIndustries,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국·캐나다·영국에서 암모니아와 요소를 만드는 세계 최대급 질소 비료 기업",
    },
    {
      stock: STOCKS.nutrien,
      relation: "producer",
      intensity: "medium",
      rationale:
        "포타시와 함께 북미 최대급 질소 비료(암모니아·요소)를 생산한다",
    },
    {
      stock: ENERGY_STOCKS.lotteFineChemical,
      relation: "consumer",
      intensity: "medium",
      rationale: "산업용 요소를 수입해 팔고 차량용 요소수를 만든다",
    },
    {
      stock: STOCKS.namhaeChemical,
      relation: "consumer",
      intensity: "low",
      rationale: "요소를 수입해 질소 비료와 복합비료 원료로 쓴다",
    },
  ],
  sources: [
    "FAO, FAOSTAT Fertilizers by Nutrient(2026 판): Nutrient nitrogen N (total) 생산 — https://www.fao.org/faostat/en/#data/RFN",
    "용도 비중: USGS, Mineral Commodity Summaries 2026: Nitrogen (fixed)—ammonia의 미국 수치 — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-nitrogen.pdf",
  ],
}
