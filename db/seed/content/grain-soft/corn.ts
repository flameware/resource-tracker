import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const corn: ContentSeed = {
  slug: "corn",
  summary:
    "사료·전분·바이오에탄올에 두루 쓰는, 세계에서 가장 많이 생산되는 곡물",
  priceDrivers: [
    "미국 중서부 작황: 미국이 세계 생산의 약 30%를 차지하고 여름 날씨가 핵심이다",
    "사료 수요: 세계 소비의 60% 남짓이 사료이고 중국의 돼지·가금 사육 규모가 크다",
    "미국 에탄올 혼합 정책(RFS)과 유가: 미국의 사료 외 소비는 에탄올이 큰 몫이다",
    "브라질 2기작(사프리냐) 작황과 남미 수출",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생산",
    unit: "천 t",
    worldTotal: 1_236_095,
    countries: [
      ["US", 378_268],
      ["CN", 294_917],
      ["BR", 136_000],
      ["EU", 59_591],
      ["AR", 49_000],
    ],
  },
  usage: {
    // 세계 국내 소비 1,252,559천 t 중 사료 786,238, 식용·종자·산업용(FSI) 466,321.
    year: 2024,
    shares: { feed: 62.8, "food-industrial": 37.2 },
  },
  exposures: [
    {
      stock: S.corn,
      relation: "tracker",
      intensity: "high",
      rationale: "CBOT 옥수수 선물을 보유해 옥수수 가격을 따라가는 상품 펀드",
    },
    {
      stock: S.miraeCornEtn,
      relation: "tracker",
      intensity: "high",
      rationale: "옥수수 선물 지수를 따라가는 국내 상장 ETN(레버리지 아님)",
    },
    {
      stock: S.ingredion,
      relation: "consumer",
      intensity: "high",
      rationale:
        "옥수수를 습식 제분해 전분·감미료를 만든다. 원가 상승분은 계약 가격으로 넘기는 편이다",
    },
    {
      stock: S.daesang,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "수입 옥수수로 전분·전분당을 만든다. 조미료·식품 사업이 섞여 있다",
    },
    {
      stock: S.farmsco,
      relation: "consumer",
      intensity: "medium",
      rationale: "배합사료를 만든다. 옥수수가 사료 원료의 큰 몫이다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Corn, 2024/25 시장연도, 2026-12 판) — https://apps.fas.usda.gov/psdonline/",
    "용도 비중: 같은 표의 세계 사료 소비(Feed Dom. Consumption)와 FSI 소비를 국내 소비 합계로 나눴다",
  ],
}
