import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const soybeans: ContentSeed = {
  slug: "soybeans",
  summary: "짜서 대두유와 사료용 대두박을 얻는 기름 작물",
  priceDrivers: [
    "브라질·미국·아르헨티나 작황: 세 나라가 세계 생산의 약 80%를 차지한다",
    "중국 수입 수요: 중국이 세계 착유의 약 30%를 차지하고 미·중 무역 갈등에 민감하다",
    "착유 마진: 대두유(바이오디젤 정책)와 대두박(사료) 가격",
    "남미 날씨: 라니냐 해의 아르헨티나·브라질 남부 가뭄",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생산",
    unit: "천 t",
    worldTotal: 428_299,
    countries: [
      ["BR", 172_500],
      ["US", 119_047],
      ["AR", 51_108],
      ["CN", 20_650],
      ["IN", 12_882],
    ],
  },
  usage: {
    // 세계 국내 소비 412,120천 t 중 착유 359,256, 사료·감모 28,267, 식용 24,597.
    // 소수점 한 자리로 반올림하면 합이 100을 넘어 정수로 적는다.
    year: 2024,
    shares: { "oilseed-crushing": 87, feed: 7, food: 6 },
  },
  exposures: [
    {
      stock: S.soyb,
      relation: "tracker",
      intensity: "high",
      rationale: "CBOT 대두 선물을 보유해 대두 가격을 따라가는 상품 펀드",
    },
    {
      stock: S.kodexSoybean,
      relation: "tracker",
      intensity: "high",
      rationale: "대두 선물 지수를 따라가는 국내 ETF(환헤지)",
    },
    {
      stock: S.bunge,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "세계 최대급 대두 착유 기업. 실적은 대두값보다 대두유·대두박과의 차이(착유 마진)에 달려 있다",
    },
    {
      stock: S.cjCheiljedang,
      relation: "consumer",
      intensity: "low",
      rationale:
        "수입 대두로 식용유(대두유)를 만든다. 바이오·가공식품 등 다른 사업이 훨씬 크다",
    },
    {
      stock: S.sempio,
      relation: "consumer",
      intensity: "low",
      rationale: "간장·된장 원료로 대두를 쓴다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Oilseed, Soybean, 2024/25 시장연도, 2026-12 판) — https://apps.fas.usda.gov/psdonline/",
    "용도 비중: 같은 표의 세계 착유(Crush)·사료(Feed Waste)·식용(Food Use) 소비를 국내 소비 합계로 나눴다",
  ],
}
