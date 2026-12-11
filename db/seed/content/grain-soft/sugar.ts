import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const sugar: ContentSeed = {
  slug: "sugar",
  summary:
    "사탕수수·사탕무에서 뽑는 감미료. 최대 생산국 브라질은 사탕수수를 설탕과 에탄올로 나눠 쓴다",
  priceDrivers: [
    "브라질 중남부 사탕수수 작황과 설탕·에탄올 생산 비율: 유가와 에탄올 값에 따라 바뀐다",
    "인도의 생산과 정부가 허용하는 수출 물량",
    "태국 작황과 아시아 몬순",
    "헤알화 가치: 헤알이 약하면 브라질 수출이 늘어난다",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 원심분리당 생산(원당 환산)",
    unit: "천 t",
    worldTotal: 181_183,
    countries: [
      ["BR", 43_700],
      ["IN", 28_000],
      ["EU", 16_697],
      ["CN", 11_160],
      ["TH", 10_240],
    ],
  },
  usage: {
    year: 2024,
    // 세계 소비 175,659천 t 중 식용(Human Dom. Consumption) 175,107, 기타 552.
    shares: { food: 99.7 },
  },
  exposures: [
    {
      stock: S.cane,
      relation: "tracker",
      intensity: "high",
      rationale: "ICE 원당 선물을 보유해 설탕 가격을 따라가는 상품 펀드",
    },
    {
      stock: S.dba,
      relation: "tracker",
      intensity: "low",
      rationale: "곡물·소프트·축산 선물을 함께 담는 농산물 펀드. 설탕은 일부다",
    },
    {
      stock: S.daehanSugar,
      relation: "consumer",
      intensity: "high",
      rationale: "원당을 수입해 설탕을 정제한다. 원가의 대부분이 원당이다",
    },
    {
      stock: S.samyang,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "원당을 수입해 설탕(큐원)을 만든다. 전분당·화학 사업이 섞여 있다",
    },
    {
      stock: S.cjCheiljedang,
      relation: "consumer",
      intensity: "low",
      rationale: "원당을 수입해 설탕(백설)을 만든다. 다른 사업이 훨씬 크다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Sugar, Centrifugal, 2024/25 시장연도, 2026-11 판) — https://apps.fas.usda.gov/psdonline/",
    "용도 비중: 같은 표의 세계 식용 소비(Human Dom. Consumption)와 기타 소비(Other Disappearance)",
  ],
}
