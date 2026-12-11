import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const cotton: ContentSeed = {
  slug: "cotton",
  summary: "옷과 직물을 만드는 대표 천연 섬유",
  priceDrivers: [
    "중국·인도·브라질·미국 작황: 네 나라가 세계 생산의 70% 남짓을 차지한다",
    "중국 방적 수요와 국가 비축 정책",
    "폴리에스터 가격: 유가와 함께 움직여 면 대체 수요를 바꾼다",
    "브라질·미국의 수출 경쟁과 무역 분쟁·관세",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 원면 생산",
    unit: "천 베일(480파운드)",
    worldTotal: 119_533,
    countries: [
      ["CN", 32_000],
      ["IN", 24_000],
      ["BR", 17_000],
      ["US", 14_410],
      ["AU", 5_600],
    ],
  },
  usage: {
    // USDA의 소비(Domestic Use)는 방적 공장 소비(mill use)다.
    year: 2024,
    shares: { textiles: 100 },
  },
  exposures: [
    {
      stock: S.dba,
      relation: "tracker",
      intensity: "low",
      rationale:
        "면화 선물을 담는 농산물 펀드. 면화는 일부다. 면화만 따라가는 상장 상품은 찾지 못했다",
    },
    {
      stock: S.gildan,
      relation: "consumer",
      intensity: "high",
      rationale: "미국 공장에서 면사를 직접 뽑아 티셔츠 등 기본 의류를 만든다",
    },
    {
      stock: S.levi,
      relation: "consumer",
      intensity: "medium",
      rationale: "데님 원가에 면화값이 들어간다. 브랜드 가격 결정력이 있다",
    },
    {
      stock: S.ilshinSpinning,
      relation: "consumer",
      intensity: "medium",
      rationale: "원면을 수입해 면사를 만드는 방적 기업",
    },
    {
      stock: S.kyungbang,
      relation: "consumer",
      intensity: "low",
      rationale: "방적 사업을 하지만 매출과 이익은 부동산 임대 비중이 크다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Cotton, 2024/25 시장연도, 2026-12 판) — https://apps.fas.usda.gov/psdonline/",
  ],
}
