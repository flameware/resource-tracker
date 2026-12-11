import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const coffee: ContentSeed = {
  slug: "coffee",
  summary: "아라비카와 로부스타로 나뉘는 커피 생두. 가격은 아라비카로 본다",
  priceDrivers: [
    "브라질 작황: 세계 생산의 약 37%를 차지하고 서리·가뭄이 값을 크게 움직인다",
    "베트남 로부스타 작황",
    "헤알화 가치: 헤알이 약하면 브라질 농가가 수출을 늘린다",
    "거래소 인증 재고와 EU 산림파괴 규정(EUDR) 같은 공급망 규제",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생두 생산(아라비카+로부스타)",
    unit: "천 자루(60kg)",
    worldTotal: 176_816,
    countries: [
      ["BR", 65_500],
      ["VN", 29_000],
      ["CO", 14_800],
      ["ET", 11_460],
      ["ID", 10_700],
    ],
  },
  usage: {
    year: 2024,
    // USDA는 소비를 볶은 커피·인스턴트로만 나눈다. 둘 다 음료다.
    shares: { food: 100 },
  },
  exposures: [
    {
      stock: S.dba,
      relation: "tracker",
      intensity: "low",
      rationale:
        "커피 선물을 담는 농산물 펀드. 커피는 일부다. 커피만 따라가는 상장 상품은 찾지 못했다",
    },
    {
      stock: S.starbucks,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "아라비카 원두를 대량으로 산다. 매출에 비해 원두 비중은 작지만 마진에 영향이 있다",
    },
    {
      stock: S.keurigDrPepper,
      relation: "consumer",
      intensity: "low",
      rationale: "캡슐 커피(K-Cup)를 판다. 음료 사업이 섞여 있다",
    },
    {
      stock: S.dongsuh,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "인스턴트 커피(맥심)를 만드는 동서식품 지분 50%를 갖는다. 실적은 지분법으로 반영된다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Coffee, Green, 2024/25 시장연도, 2026-07 판) — https://apps.fas.usda.gov/psdonline/",
  ],
}
