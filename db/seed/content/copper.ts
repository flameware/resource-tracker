import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const copper: ContentSeed = {
  symbol: "Cu",
  summary: "전기가 잘 통해 전선·전력망·전기차에 두루 쓰이는 대표 산업금속",
  priceDrivers: [
    "중국의 건설·전력망 투자: 중국이 세계 최대 소비국이다",
    "칠레·페루·콩고민주공화국 광산 공급: 품위 하락과 광산 사고·파업이 공급을 줄인다",
    "전기차·재생에너지·데이터센터 전력 수요",
    "미국 관세와 달러 가치: 2025년에는 관세 불확실성으로 COMEX 연평균 가격이 사상 최고였다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(구리 함량)",
    unit: "천 t",
    worldTotal: 23_000,
    countries: [
      ["CL", 5_300],
      ["CD", 3_200],
      ["PE", 2_700],
      ["CN", 1_800],
      ["RU", 1_300],
    ],
  },
  usage: {
    year: 2025,
    shares: {
      construction: 25,
      "consumer-goods": 22,
      electrical: 18,
      transportation: 15,
      machinery: 11,
      other: 9,
    },
  },
  exposures: [
    {
      stock: STOCKS.tigerCopper,
      relation: "tracker",
      intensity: "high",
      rationale: "구리 실물 가격을 따라가는 국내 상장 ETF",
    },
    {
      stock: STOCKS.cper,
      relation: "tracker",
      intensity: "high",
      rationale: "COMEX 구리 선물을 보유해 구리 가격을 따라가는 상품 펀드",
    },
    {
      stock: STOCKS.freeport,
      relation: "producer",
      intensity: "high",
      rationale:
        "인도네시아 그라스베르그 등 대형 구리 광산을 운영한다. 매출의 중심이 구리다",
    },
    {
      stock: STOCKS.southernCopper,
      relation: "producer",
      intensity: "high",
      rationale: "페루·멕시코에서 구리를 캐고 제련하는 순수 구리 생산 기업",
    },
    {
      stock: STOCKS.poongsan,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "구리 판·관 등 신동 제품을 만든다. 원가 상승분은 판매가에 넘기지만 재고 평가로 실적이 출렁인다",
    },
    {
      stock: STOCKS.taihanCable,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "전선 원가의 큰 몫이 구리다. 구리값이 오르면 매출이 커지고 수주 시점에 따라 마진이 흔들린다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Copper — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-copper.pdf",
    "용도 비중: ICSG, The World Copper Factbook 2026 (2025년 용도, IWCC 인용) — https://icsg.org/copper-factbook/",
  ],
}
