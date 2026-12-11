import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const wheat: ContentSeed = {
  slug: "wheat",
  summary:
    "빵·국수·과자의 원료가 되는 주식 곡물. 가격은 미국 경질적색동계밀(HRW)로 본다",
  priceDrivers: [
    "흑해 수출: 러시아가 최대 수출국이라 작황·수출 쿼터·전쟁 위험이 값을 흔든다",
    "북반구 날씨와 작황: 중국·EU·인도·미국·캐나다·호주 생산 전망(USDA 월간 WASDE)",
    "주요 수입국(이집트·중국 등) 구매와 달러 가치",
    "옥수수 가격: 사료용으로 서로 대체된다",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생산",
    unit: "천 t",
    worldTotal: 799_000,
    countries: [
      ["CN", 140_099],
      ["EU", 121_055],
      ["IN", 113_292],
      ["RU", 81_600],
      ["US", 53_851],
    ],
  },
  usage: {
    year: 2024,
    // 세계 국내 소비 798,708천 t 중 사료 156,805, 식용·종자·산업용(FSI) 641,903.
    shares: { "food-industrial": 80.4, feed: 19.6 },
  },
  exposures: [
    {
      stock: S.weat,
      relation: "tracker",
      intensity: "high",
      rationale: "CBOT 밀 선물을 보유해 밀 가격을 따라가는 상품 펀드",
    },
    {
      stock: S.kodexThreeAgri,
      relation: "tracker",
      intensity: "medium",
      rationale:
        "옥수수·콩·밀 선물을 함께 담는 국내 ETF(환헤지). 밀은 세 품목 중 하나다",
    },
    {
      stock: S.daehanFlour,
      relation: "consumer",
      intensity: "high",
      rationale:
        "밀을 수입해 밀가루를 만드는 제분 기업. 원가의 큰 몫이 원맥이다",
    },
    {
      stock: S.sajoDongaone,
      relation: "consumer",
      intensity: "high",
      rationale: "수입 밀로 밀가루를 만드는 제분 기업",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Wheat, 2024/25 시장연도, 2026-12 판) — https://apps.fas.usda.gov/psdonline/",
    "용도 비중: 같은 표의 세계 사료 소비(Feed Dom. Consumption)와 FSI 소비를 국내 소비 합계로 나눴다",
  ],
}
