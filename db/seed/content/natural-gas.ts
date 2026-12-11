import { STOCKS } from "./stocks"
import { ENERGY_STOCKS } from "./stocks-energy"
import type { ContentSeed } from "./types"

export const naturalGas: ContentSeed = {
  slug: "natural-gas",
  summary:
    "발전·난방·공장 연료이자 비료·화학 원료. 가격은 미국 헨리허브 현물로 본다",
  priceDrivers: [
    "날씨: 겨울 난방과 여름 냉방 전력 수요",
    "미국 셰일가스 생산과 지하 저장 재고",
    "LNG 수출 설비 증설: 미국 가스값이 유럽·아시아 가격과 이어진다",
    "러시아 파이프라인 가스 공급 차질과 유럽 재고",
  ],
  production: {
    year: 2025,
    basis: "건성 천연가스 생산",
    unit: "십억 m3",
    worldTotal: 4_269.8,
    countries: [
      ["US", 1_112.5],
      ["RU", 622.1],
      ["IR", 277.3],
      ["CN", 275.1],
      ["CA", 205.6],
    ],
  },
  usage: {
    // 발전은 발전소·열 공급용, 화학은 화학 공장 연료와 비료·화학 원료를 합친 값이다.
    year: 2023,
    shares: {
      "power-generation": 34.8,
      industrial: 29.2,
      buildings: 20.1,
      chemicals: 10.3,
      "transport-fuel": 3.7,
    },
  },
  exposures: [
    {
      stock: ENERGY_STOCKS.eqt,
      relation: "producer",
      intensity: "high",
      rationale: "미국 애팔래치아 분지의 최대 천연가스 생산 기업",
    },
    {
      stock: ENERGY_STOCKS.ung,
      relation: "tracker",
      intensity: "high",
      rationale: "헨리허브 천연가스 근월물 선물을 따라가는 ETF",
    },
    {
      stock: STOCKS.kepco,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "LNG 발전 단가가 전력 도매가격(SMP)을 정하는 때가 많아 가스값이 오르면 전력 구입비가 늘어난다",
    },
    {
      stock: ENERGY_STOCKS.kogas,
      relation: "consumer",
      intensity: "low",
      rationale:
        "LNG를 수입해 국내에 도매로 공급한다. 원료비가 요금에 연동돼 넘어가는 구조라 영향이 직접적이지 않다",
    },
  ],
  sources: [
    "EIA, International Energy Statistics: Dry natural gas production (INTL.26-1-*-BCM.A, 2026-11-19 갱신) — https://www.eia.gov/international/data/world",
    "용도 비중: EIA 부문별 최종 소비(end-use) 데이터의 2023년 세계 천연가스 소비 — https://www.eia.gov/international/content/end-use.csv",
  ],
}
