import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { BATTERY_STOCKS as B } from "./stocks"

export const cobalt: ContentSeed = {
  symbol: "Co",
  summary:
    "2차전지 양극재와 항공기 엔진용 초합금에 쓰는 금속. 대부분 구리·니켈의 부산물로 나온다",
  priceDrivers: [
    "콩고민주공화국 수출 정책: 세계 광산 생산의 73%를 차지하며, 2025년 수출 금지 뒤 쿼터제로 바꿨다(USGS)",
    "인도네시아 니켈 제련(HPAL)에서 나오는 부산물 코발트 증가",
    "전기차 배터리 수요와 코발트를 덜 쓰는 양극재(LFP·하이니켈)로의 전환",
    "구리·니켈 광산 생산: 코발트 대부분이 두 금속의 부산물이라 자체 가격보다 주산물 생산에 따라 공급이 움직인다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(코발트 함량)",
    unit: "t",
    worldTotal: 310_000,
    countries: [
      ["CD", 230_000],
      ["ID", 44_000],
      ["RU", 7_700],
      ["MG", 3_900],
      ["AU", 3_700],
    ],
  },
  usage: {
    year: 2024,
    // Cobalt Institute 수요 비중: 전기차 43%+휴대기기 30%를 배터리로, 초합금 8%를 합금으로,
    // 초경합금 공구 4%를 기계로, 세라믹·안료 3%+촉매 3%를 화학으로 묶었다. 기타 9%는 뺀다.
    shares: {
      batteries: 73,
      alloys: 8,
      chemicals: 6,
      machinery: 4,
    },
  },
  exposures: [
    {
      stock: STOCKS.vale,
      relation: "producer",
      intensity: "low",
      rationale:
        "캐나다 니켈 광산에서 부산물로 코발트를 생산한다. 매출의 중심은 철광석이다",
    },
    {
      stock: B.cosmoChemical,
      relation: "producer",
      intensity: "medium",
      rationale:
        "폐배터리 등을 재활용해 황산코발트를 만든다. 이산화티타늄 사업이 섞여 있다",
    },
    {
      stock: STOCKS.ecoproBm,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "NCA·NCM 양극재에 코발트를 쓴다. 판매가가 메탈 가격에 연동돼 시차를 두고 실적에 반영된다",
    },
    {
      stock: B.lgEnergySolution,
      relation: "consumer",
      intensity: "low",
      rationale:
        "삼원계 배터리를 만든다. 코발트는 양극재를 거쳐 들어오고 판매가 연동으로 일부 전가된다",
    },
    {
      stock: B.ati,
      relation: "consumer",
      intensity: "low",
      rationale:
        "항공기 엔진용 니켈·코발트 초합금을 만든다. 코발트는 원재료의 일부다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Cobalt — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-cobalt.pdf",
    "용도 비중: Cobalt Institute, Cobalt Factsheet(2025-07), 출처 Cobalt Market Report 2024 — https://www.cobaltinstitute.org/wp-content/uploads/2025/07/Cobalt-Factsheet_July-2025.pdf",
  ],
}
