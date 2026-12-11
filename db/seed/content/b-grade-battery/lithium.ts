import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { BATTERY_STOCKS as S } from "./stocks"

export const lithium: ContentSeed = {
  symbol: "Li",
  summary:
    "가장 가벼운 금속. 쓰임의 90% 가까이가 리튬이온 2차전지 양극재·전해질이다",
  priceDrivers: [
    "전기차·에너지저장장치(ESS) 판매: 2025년 세계 소비가 전년보다 20% 늘었다(USGS)",
    "공급 증설 속도: 2025년 광산 생산이 31% 늘며 상반기 공급 과잉 우려로 값이 눌렸다",
    "호주 스포듀민 광산과 칠레·아르헨티나 염호의 증설·감산 결정",
    "중국 탄산리튬 현물 가격: 리튬 금속은 탄산리튬에서 얻은 염화리튬을 전기분해해 만들어 원료 값이 원가를 좌우한다",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(리튬 함량). 세계 합계는 미국을 뺀 값(미국 생산은 비공개)",
    unit: "t",
    worldTotal: 290_000,
    countries: [
      ["AU", 92_000],
      ["CN", 62_000],
      ["CL", 56_000],
      ["ZW", 28_000],
      ["AR", 23_000],
    ],
  },
  usage: {
    // 연속주조 몰드 플럭스(1%)는 제강 공정에 쓰여 철강으로 둔다. 공기 처리·의약(각 1%)과 기타(3%)는 뺀다.
    year: 2025,
    shares: {
      batteries: 88,
      "ceramics-glass": 4,
      lubricants: 2,
      steel: 1,
    },
  },
  exposures: [
    {
      stock: S.albemarle,
      relation: "producer",
      intensity: "high",
      rationale:
        "세계 최대급 리튬 생산 기업. 호주 광산과 칠레 염호에서 캐고, 매출의 중심이 리튬 화합물이다",
    },
    {
      stock: S.sqm,
      relation: "producer",
      intensity: "medium",
      rationale:
        "칠레 아타카마 염호에서 탄산리튬을 만든다. 비료·요오드 사업이 섞여 있다",
    },
    {
      stock: S.lit,
      relation: "tracker",
      intensity: "medium",
      rationale:
        "리튬 채굴·정련 기업과 배터리 기업을 담는 ETF. 리튬 가격 자체를 따르지는 않는다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "producer",
      intensity: "low",
      rationale:
        "아르헨티나 염호와 국내 수산화리튬 공장으로 리튬 사업을 한다. 매출의 대부분은 철강이다",
    },
    {
      stock: STOCKS.ecoproBm,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "양극재 기업. 수산화리튬이 큰 원재료이고 판매가가 메탈 가격에 연동돼 시차를 두고 실적에 반영된다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Lithium — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-lithium.pdf",
  ],
}
