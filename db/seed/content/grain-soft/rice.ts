import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const rice: ContentSeed = {
  slug: "rice",
  summary:
    "아시아 인구의 주식. 대부분 생산국 안에서 먹어 국제 교역은 생산의 10% 남짓이다",
  priceDrivers: [
    "인도 수출 정책: 최대 수출국인 인도가 2023년 수출을 제한했다가 2024년 풀면서 국제 가격이 크게 움직였다",
    "아시아 몬순 강수와 엘니뇨",
    "필리핀·인도네시아 등 수입국 정부의 구매",
    "태국·베트남·인도의 수출 가격 경쟁",
  ],
  production: {
    year: 2024,
    basis: "2024/25 시장연도 생산(정미 기준)",
    unit: "천 t",
    worldTotal: 542_114,
    countries: [
      ["IN", 150_184],
      ["CN", 145_275],
      ["BD", 36_600],
      ["ID", 34_100],
      ["VN", 26_850],
    ],
  },
  usage: {
    // 세계 소비 540.0백만 t 중 식용 434.5. 나머지(사료·종자·가공·감모)는 FAO가 나눠 내지 않는다.
    year: 2024,
    shares: { food: 80.5 },
  },
  exposures: [
    {
      stock: S.abInbev,
      relation: "consumer",
      intensity: "low",
      rationale:
        "버드와이저 양조에 쌀을 부원료로 써 미국의 큰 쌀 구매자다. 매출에 비해 쌀 원가는 작다",
    },
    {
      stock: S.cjCheiljedang,
      relation: "consumer",
      intensity: "low",
      rationale:
        "즉석밥(햇반)을 만든다. 국산 쌀을 주로 써 국제 쌀값보다 국내 쌀값 영향이 크다",
    },
    {
      stock: S.ottogi,
      relation: "consumer",
      intensity: "low",
      rationale: "즉석밥(오뚜기밥)을 만든다. 쌀은 여러 원료 중 하나다",
    },
  ],
  sources: [
    "USDA FAS, PSD Online(Rice, Milled, 2024/25 시장연도, 2026-12 판) — https://apps.fas.usda.gov/psdonline/",
    "용도 비중: FAO, Food Outlook – Biannual report on global food markets, 2025년 11월, Table 1.4(2024/25 추정) — https://openknowledge.fao.org/server/api/core/bitstreams/0640f1d6-f2a3-4282-87c7-e0be6a4df820/content",
  ],
}
