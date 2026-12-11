import { BATTERY_STOCKS } from "../b-grade-battery/stocks"
import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { MINOR_METALS_STOCKS as S } from "./stocks"

export const niobium: ContentSeed = {
  symbol: "Nb",
  summary:
    "강철에 조금 넣어 강도를 높이는(고장력강) 금속. 대부분 페로니오븀으로 거래되고 세계 생산의 93%가 브라질이다",
  priceDrivers: [
    "가격 기준: 한국 수입 단가(CIF)는 니오븀 금속(HSK 8112.92)의 운임·보험료 포함 도착가라 철강이 주로 쓰는 페로니오븀 값과 다르다",
    "브라질 집중: 브라질이 생산의 93%, 캐나다가 5%를 차지하고 거래소 시세 없이 장기 계약으로 거래돼 값이 잘 움직이지 않는다(미국 페로니오븀 단가 2023~2025년 kg당 25~26달러, USGS)",
    "철강 경기: 세계 소비의 89%가 철강이고 건설 49%, 자동차·조선 24%, 석유·가스 16% 순이다(USGS 광물연보 2022)",
    "항공우주 수요: 니오븀 금속·합금은 항공기 엔진 초합금과 로켓 노즐에 쓴다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(니오븀 함량, 추정)",
    unit: "t",
    worldTotal: 112_000,
    countries: [
      ["BR", 104_000],
      ["CA", 6_000],
      ["CD", 970],
      ["RU", 300],
      ["RW", 200],
    ],
  },
  usage: {
    // USGS 광물연보 2022가 Project Blue 등을 인용한 세계 소비. 자성 소재 1%는 맞는 산업이 없어 뺀다.
    year: 2022,
    shares: { steel: 89, alloys: 9, chemicals: 1 },
  },
  exposures: [
    {
      stock: S.niocorp,
      relation: "producer",
      intensity: "medium",
      rationale:
        "네브래스카 Elk Creek 니오븀·스칸듐·타이타늄 광산을 개발 중이다. 아직 생산 전이라 매출은 없지만 사업 가치가 니오븀 값에 달려 있다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "low",
      rationale:
        "자동차·조선·건설용 고장력강에 페로니오븀을 넣는다. 철강 원가에서 니오븀이 차지하는 몫은 작다",
    },
    {
      stock: STOCKS.hyundaiSteel,
      relation: "consumer",
      intensity: "low",
      rationale:
        "자동차 강판·조선용 후판 등 고장력강에 페로니오븀을 쓴다. 원가에서 차지하는 몫은 작다",
    },
    {
      stock: BATTERY_STOCKS.ati,
      relation: "consumer",
      intensity: "low",
      rationale:
        "항공우주용 니오븀 합금과 니오븀을 넣은 초합금을 만든다. 니오븀은 원재료의 일부다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Niobium — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-niobium.pdf",
    "USGS, 2022 Minerals Yearbook: Niobium — https://pubs.usgs.gov/myb/vol1/2022/myb1-2022-niobium.pdf",
  ],
}
