import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const nickel: ContentSeed = {
  symbol: "Ni",
  summary: "스테인리스강의 주원료이자 하이니켈 2차전지 양극재에 들어가는 금속",
  priceDrivers: [
    "인도네시아 공급: 세계 광산 생산의 3분의 2를 차지하며, 광산 허가(RKAB) 물량이 가격을 좌우한다",
    "중국 스테인리스강 생산",
    "전기차 배터리 수요와 양극재 종류(하이니켈 대 LFP) 변화",
    "호주·뉴칼레도니아 등 고원가 광산의 감산",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(니켈 함량)",
    unit: "t",
    worldTotal: 3_900_000,
    countries: [
      ["ID", 2_600_000],
      ["PH", 270_000],
      ["RU", 200_000],
      ["CA", 140_000],
      ["NC", 140_000],
    ],
  },
  usage: {
    year: 2024,
    shares: {
      "stainless-steel": 66,
      batteries: 16,
      alloys: 6,
      plating: 5,
      steel: 3,
      other: 4,
    },
  },
  exposures: [
    {
      stock: STOCKS.vale,
      relation: "producer",
      intensity: "medium",
      rationale:
        "캐나다·인도네시아에서 니켈을 생산하는 대형 광산 기업. 매출의 중심은 철광석이다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "자회사 포스코가 스테인리스강을 만든다. 니켈은 스테인리스 원가의 큰 몫이다",
    },
    {
      stock: STOCKS.ecoproBm,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "하이니켈 양극재를 만든다. 판매가가 메탈 가격에 연동돼 니켈값이 실적에 시차를 두고 반영된다",
    },
    {
      stock: STOCKS.lnf,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "하이니켈 양극재 기업. 니켈 가격이 판매가와 재고 평가에 함께 반영된다",
    },
    {
      stock: STOCKS.poscoFutureM,
      relation: "consumer",
      intensity: "low",
      rationale:
        "양극재 사업에서 니켈을 쓴다. 음극재·내화물 사업이 있어 노출이 상대적으로 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Nickel — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-nickel.pdf",
    "용도 비중: Nickel Institute, Nickel 매거진 Vol.40 No.2(2025) ‘Nickel first use 2024’(기타에 주물 2% 포함) — https://www.cedinox.es/export/sites/cedinox/.galleries/publicaciones-tecnicas/nickelvol40no2_summer_2025_eng_fb.pdf",
  ],
}
