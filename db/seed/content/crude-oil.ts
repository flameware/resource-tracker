import { ENERGY_STOCKS } from "./stocks-energy"
import type { ContentSeed } from "./types"

export const crudeOil: ContentSeed = {
  slug: "crude-oil",
  summary:
    "세계에서 가장 많이 거래되는 에너지 원자재. 가격은 브렌트유 현물로 본다",
  priceDrivers: [
    "OPEC+의 감산·증산 결정: 사우디·러시아가 공급량을 조절한다",
    "미국 셰일 생산: 시추 리그 수와 유정 생산성",
    "세계 경기와 중국·인도의 수송 연료 수요",
    "중동·러시아 지정학 위험과 제재",
    "미국 원유 재고와 달러 가치",
  ],
  production: {
    year: 2025,
    basis: "원유 생산(리스 콘덴세이트 포함, NGL 제외)",
    unit: "천 배럴/일",
    worldTotal: 84_463,
    countries: [
      ["US", 13_662],
      ["RU", 9_885],
      ["SA", 9_549],
      ["CA", 4_964],
      ["IQ", 4_388],
    ],
  },
  usage: {
    // 원유가 아니라 석유제품 최종 소비 기준이다. 산업 연료는 '산업용', 석유화학 원료(나프타 등)는 '화학'.
    year: 2023,
    shares: {
      "transport-fuel": 60.2,
      industrial: 18.8,
      chemicals: 10.5,
      buildings: 6.4,
      "power-generation": 3.4,
    },
  },
  exposures: [
    {
      stock: ENERGY_STOCKS.exxonMobil,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 퍼미안 분지·가이아나 등에서 원유를 캐는 미국 최대 석유 기업. 정제·화학 사업이 섞여 있다",
    },
    {
      stock: ENERGY_STOCKS.uso,
      relation: "tracker",
      intensity: "high",
      rationale:
        "WTI 원유 근월물 선물을 따라가는 ETF. 브렌트유와 방향은 같지만 값이 똑같지는 않다",
    },
    {
      stock: ENERGY_STOCKS.kodexWti,
      relation: "tracker",
      intensity: "high",
      rationale: "WTI 원유 선물을 따라가는 환헤지형 ETF",
    },
    {
      stock: ENERGY_STOCKS.sOil,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "원유를 전량 수입해 정제한다. 유가 자체보다 정제 마진에 실적이 더 크게 움직인다",
    },
    {
      stock: ENERGY_STOCKS.skInnovation,
      relation: "consumer",
      intensity: "low",
      rationale:
        "국내 최대 정유사 SK에너지를 거느린다. 배터리 등 다른 사업이 커서 유가 영향이 희석된다",
    },
  ],
  sources: [
    "EIA, International Energy Statistics: Crude oil including lease condensate production (INTL.57-1-*-TBPD.A, 2026-11-09 갱신) — https://www.eia.gov/international/data/world",
    "용도 비중: EIA 부문별 최종 소비(end-use) 데이터의 2023년 세계 석유 소비 — https://www.eia.gov/international/content/end-use.csv",
  ],
}
