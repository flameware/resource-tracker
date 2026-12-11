import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const uranium: ContentSeed = {
  symbol: "U",
  summary: "원자력 발전의 연료. 가격은 우라늄 정광(U3O8) 시세로 본다",
  priceDrivers: [
    "원전 신규 건설과 수명 연장: 전력 회사들의 장기 계약 수요",
    "카자흐스탄(카자톰프롬)·캐나다(카메코) 생산 계획",
    "러시아산 농축 우라늄 수입 제한 등 공급망 재편",
    "실물 우라늄 펀드의 현물 매입",
  ],
  production: {
    // USGS MCS는 우라늄을 다루지 않아 세계원자력협회(WNA) 국가별 생산 통계를 쓴다.
    year: 2024,
    basis: "광산 생산(우라늄 함량)",
    unit: "tU",
    worldTotal: 60_213,
    countries: [
      ["KZ", 23_270],
      ["CA", 14_309],
      ["NA", 7_333],
      ["AU", 4_598],
      ["UZ", 4_000],
    ],
  },
  usage: {
    year: 2023,
    shares: { "nuclear-power": 95, other: 5 },
  },
  exposures: [
    {
      stock: STOCKS.cameco,
      relation: "producer",
      intensity: "high",
      rationale:
        "캐나다 시가레이크·맥아더리버 광산을 운영하는 서방 최대 우라늄 생산 기업",
    },
    {
      stock: STOCKS.urnm,
      relation: "producer",
      intensity: "high",
      rationale: "우라늄 광산 기업과 실물 우라늄 펀드에 투자하는 ETF",
    },
    {
      stock: STOCKS.kepco,
      relation: "consumer",
      intensity: "low",
      rationale:
        "자회사 한국수력원자력이 원전 연료로 우라늄을 산다. 발전 원가에서 연료비 비중은 작다",
    },
  ],
  sources: [
    "World Nuclear Association, Uranium Production by Country (2024) — https://world-nuclear.org/information-library/facts-and-figures/uranium-production-by-country",
    "용도 비중: WNA 수치를 인용한 2차 자료(JPT) — https://jpt.spe.org/twa/the-nuclear-renaissance-in-a-geopolitical-crossfire-uraniums-role-in-the-net-zero-transition",
  ],
}
