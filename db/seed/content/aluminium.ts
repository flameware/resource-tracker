import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const aluminium: ContentSeed = {
  symbol: "Al",
  summary:
    "가볍고 녹슬지 않아 자동차·캔·건축재에 많이 쓰는 금속으로, 만드는 데 전기가 많이 든다",
  priceDrivers: [
    "전력 가격: 제련 원가에서 전기료 비중이 크다",
    "중국 생산 상한: 중국이 연 4,500만 t 안팎에서 증설을 묶어 두고 있다",
    "보크사이트·알루미나 공급(기니·호주)",
    "미국·유럽의 관세와 러시아산 제재",
  ],
  production: {
    year: 2025,
    basis: "1차 알루미늄 제련 생산",
    unit: "천 t",
    worldTotal: 74_000,
    countries: [
      ["CN", 45_000],
      ["IN", 4_200],
      ["RU", 3_900],
      ["CA", 3_300],
      ["AE", 2_700],
    ],
  },
  usage: {
    year: 2020,
    shares: {
      construction: 24.7,
      transportation: 23.1,
      packaging: 17.2,
      electrical: 12.1,
      machinery: 11.4,
      "consumer-goods": 5.7,
    },
  },
  exposures: [
    {
      stock: STOCKS.alcoa,
      relation: "producer",
      intensity: "high",
      rationale:
        "보크사이트부터 알루미나·1차 알루미늄까지 생산하는 미국 최대 알루미늄 기업",
    },
    {
      stock: STOCKS.centuryAluminum,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국·아이슬란드에서 1차 알루미늄을 제련한다. 매출이 알루미늄 가격에 거의 그대로 묶여 있다",
    },
    {
      stock: STOCKS.ball,
      relation: "consumer",
      intensity: "low",
      rationale:
        "알루미늄 음료 캔을 만든다. 원가는 대부분 고객에게 넘기지만 수요와 마진에 영향을 받는다",
    },
    {
      stock: STOCKS.joilAluminium,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "알루미늄 괴를 사서 판재·코일로 가공한다. 판매가가 괴 가격에 연동돼 재고 평가손익이 생긴다",
    },
    {
      stock: STOCKS.samaAluminium,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "알루미늄 박(포장재·2차전지 양극박)을 만든다. 알루미늄 괴가 주원료다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Aluminum — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-aluminum.pdf",
    "용도 비중: IAI 의뢰 CRU 보고서 ‘Opportunities for aluminium in a post-Covid economy’(2022, 2020년 세계 수요, 포장재는 호일 포함) — https://international-aluminium.org/wp-content/uploads/2022/03/CRU-Opportunities-for-aluminium-in-a-post-Covid-economy-Report.pdf",
  ],
}
