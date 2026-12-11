import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { BATTERY_STOCKS as S } from "./stocks"

export const manganese: ContentSeed = {
  symbol: "Mn",
  summary:
    "철강을 단단하게 하는 합금 원소. 90% 넘게 철강에 쓰이고 일부가 2차전지 양극재에 들어간다",
  priceDrivers: [
    "세계 철강 생산: 망간 소비는 철강 업황을 그대로 따른다(USGS)",
    "남아프리카공화국·가봉 공급: 두 나라가 세계 광산 생산의 60%를 넘는다",
    "호주 대형 광산의 가동 차질: 2024년 사이클론으로 멈췄다가 2025년 5월 재가동했다",
    "중국 전해 망간 생산: 전해 망간 금속은 대부분 중국에서 광석을 전기분해해 만들어 광석 값과 전력 가격이 원가를 좌우한다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(망간 함량, 추정)",
    unit: "천 t",
    worldTotal: 20_000,
    countries: [
      ["ZA", 7_600],
      ["GA", 5_000],
      ["GH", 2_000],
      ["AU", 1_600],
      ["BR", 800],
    ],
  },
  usage: {
    // USGS 연감은 '철강 90% 넘게, 배터리 5% 가까이, 비철 합금 3% 가까이'로 적는다. 그 하한값을 넣는다.
    year: 2023,
    shares: { steel: 90, batteries: 5, alloys: 3 },
  },
  exposures: [
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "low",
      rationale:
        "자회사 포스코가 철강을 만든다. 망간은 합금철로 들어가지만 원가에서 차지하는 몫은 작다",
    },
    {
      stock: STOCKS.hyundaiSteel,
      relation: "consumer",
      intensity: "low",
      rationale:
        "고로·전기로 제강에 망간 합금철을 쓴다. 원가의 중심은 철광석·석탄·철스크랩이다",
    },
    {
      stock: S.nucor,
      relation: "consumer",
      intensity: "low",
      rationale:
        "미국 최대 전기로 철강 기업. 망간 합금철을 쓰지만 원가에서 차지하는 몫은 작다. 미국에 상장된 망간 생산 기업은 찾지 못했다",
    },
    {
      stock: STOCKS.ecoproBm,
      relation: "consumer",
      intensity: "low",
      rationale:
        "NCM 양극재에 망간을 쓴다. 니켈·리튬·코발트보다 원가 몫이 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Manganese — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-manganese.pdf",
    "용도 비중: USGS, 2023 Minerals Yearbook: Manganese(Advance Release) — https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-manganese.pdf",
  ],
}
