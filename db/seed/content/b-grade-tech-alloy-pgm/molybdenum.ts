import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const molybdenum: ContentSeed = {
  symbol: "Mo",
  summary:
    "스테인리스강·합금강을 단단하고 녹슬지 않게 하는 첨가 금속. 상당량이 구리 광산의 부산물로 나온다",
  priceDrivers: [
    "구리 광산 부산물 공급: 중국·미국 밖에서는 모두 구리 광산에서 나와 구리 생산·광석 품위에 따라 움직인다(USGS)",
    "철강 수요: 스테인리스강·건설용 강·공구강·주철",
    "중국 생산과 수출 통제: 중국이 세계 생산의 약 37%이고, 2025년 2월 몰리브덴 분말 수출을 통제했다",
    "에너지 인프라 투자: 재생에너지 설비 투자로 소비가 강하게 이어질 것으로 본다(USGS)",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(몰리브덴 함량)",
    unit: "t",
    worldTotal: 260_000,
    countries: [
      ["CN", 97_000],
      ["CL", 42_000],
      ["US", 40_000],
      ["PE", 39_000],
      ["MX", 17_000],
    ],
  },
  usage: {
    // IMOA의 2022년 1차 용도(새로 캔 몰리브덴 286,440t 기준). 건설용 강·공구강·고속도강·주철 54%를 철강으로 둔다.
    // 나머지 21%(니켈 합금·화합물·금속 몰리브덴)는 나눈 값이 없어 넣지 않는다.
    year: 2022,
    shares: { "stainless-steel": 25, steel: 54 },
  },
  exposures: [
    {
      stock: STOCKS.freeport,
      relation: "producer",
      intensity: "medium",
      rationale:
        "미국 콜로라도의 몰리브덴 전용 광산(Climax·Henderson)과 구리 광산 부산물로 몰리브덴을 캔다. 매출의 중심은 구리·금이다",
    },
    {
      stock: S.centerra,
      relation: "producer",
      intensity: "medium",
      rationale:
        "몰리브덴 사업부가 미국 아이다호 Thompson Creek 광산(2027년 재가동 예정)과 펜실베이니아 Langeloth 가공 공장을 운영한다. 주력은 금이다",
    },
    {
      stock: STOCKS.southernCopper,
      relation: "producer",
      intensity: "low",
      rationale: "페루·멕시코 구리 광산에서 몰리브덴을 부산물로 생산한다",
    },
    {
      stock: S.seahBestee,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "특수강(합금강) 회사로 몰리브덴을 합금 원료로 쓰며, 원료값을 제품값에 옮기기까지 시차가 있다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "low",
      rationale:
        "스테인리스강·고급 강재에 몰리브덴을 넣는다. 철광석·석탄에 비하면 원가 비중은 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Molybdenum — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-molybdenum.pdf",
    "용도 비중: IMOA, Molybdenum and its applications (Use 2022) — https://www.imoa.info/molybdenum-uses/molybdenum-uses.php",
  ],
}
