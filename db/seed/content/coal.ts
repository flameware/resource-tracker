import { STOCKS } from "./stocks"
import { ENERGY_STOCKS } from "./stocks-energy"
import type { ContentSeed } from "./types"

export const coal: ContentSeed = {
  slug: "coal",
  summary:
    "발전과 제철에 쓰는 화석연료. 가격은 호주 뉴캐슬 발전용 석탄으로 본다",
  priceDrivers: [
    "중국·인도의 전력 수요와 자국 석탄 생산",
    "인도네시아·호주의 수출 물량과 우기·홍수",
    "천연가스 가격: 가스가 비싸지면 석탄 발전이 늘어난다",
    "탄소 규제와 석탄 발전 감축 정책",
  ],
  production: {
    year: 2025,
    basis: "석탄 생산(갈탄 포함)",
    unit: "백만 t",
    worldTotal: 8_791,
    countries: [
      ["CN", 4_440],
      ["IN", 1_006],
      ["ID", 790],
      ["US", 479],
      ["RU", 476],
    ],
  },
  usage: {
    // 발전용 석탄과 제철용 원료탄(코크스 포함)을 합친 소비 기준이다.
    year: 2023,
    shares: {
      "power-generation": 64.6,
      steel: 18.0,
      industrial: 14.0,
      buildings: 1.8,
      chemicals: 1.1,
    },
  },
  exposures: [
    {
      stock: ENERGY_STOCKS.peabody,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 파우더리버 분지와 호주에서 발전용·제철용 석탄을 캐는 미국 최대 석탄 기업",
    },
    {
      stock: ENERGY_STOCKS.coreNaturalResources,
      relation: "producer",
      intensity: "high",
      rationale:
        "CONSOL Energy와 Arch Resources가 합쳐진 회사. 미국 동부에서 수출용 석탄을 캔다",
    },
    {
      stock: STOCKS.kepco,
      relation: "consumer",
      intensity: "medium",
      rationale: "발전 자회사들이 수입 유연탄으로 석탄 발전소를 돌린다",
    },
    {
      stock: STOCKS.poscoHoldings,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "철강 자회사 포스코가 고로용 원료탄을 대량 수입한다. 원료탄은 발전용 석탄과 값이 따로 움직이기도 한다",
    },
  ],
  sources: [
    "EIA, International Energy Statistics: Coal production (INTL.7-1-*-MT.A, 2026-11-19 갱신) — https://www.eia.gov/international/data/world",
    "용도 비중: EIA 부문별 최종 소비(end-use) 데이터의 2023년 세계 석탄(발전용 석탄 + 원료탄·코크스) 소비 — https://www.eia.gov/international/content/end-use.csv",
  ],
}
