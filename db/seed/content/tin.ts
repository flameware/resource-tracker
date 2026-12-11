import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const tin: ContentSeed = {
  symbol: "Sn",
  summary:
    "전자제품 납땜(솔더)에 가장 많이 쓰이는, 시장이 작고 가격 변동이 큰 금속",
  priceDrivers: [
    "반도체·전자제품 경기: 솔더 수요가 전체 수요의 절반가량이다",
    "미얀마 와주(Wa) 지역 광산 가동 여부",
    "인도네시아 수출 허가와 불법 채굴 단속",
    "콩고민주공화국 비시에 광산 등 분쟁 지역 공급 차질",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(주석 함량)",
    unit: "t",
    worldTotal: 290_000,
    countries: [
      ["CN", 71_000],
      ["ID", 61_000],
      ["PE", 33_000],
      ["BR", 28_000],
      ["CD", 27_000],
    ],
  },
  usage: {
    year: 2023,
    shares: { solder: 51 },
  },
  exposures: [
    {
      stock: STOCKS.mkElectron,
      relation: "consumer",
      intensity: "medium",
      rationale: "반도체 패키지용 솔더볼을 만든다. 솔더볼은 주석 합금이다",
    },
    {
      stock: STOCKS.duksanHiMetal,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "반도체 패키지용 솔더볼·솔더 페이스트를 만든다. 주석이 주원료다",
    },
    {
      stock: STOCKS.amkor,
      relation: "consumer",
      intensity: "low",
      rationale:
        "반도체 후공정(패키징) 기업으로 솔더를 많이 쓰지만 원가에서 차지하는 몫은 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Tin — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-tin.pdf",
    "용도 비중: International Tin Association, ‘Tin use in recovery cycle’(2024) — https://www.internationaltin.org/ita-study-tin-use-in-recovery-cycle/",
  ],
}
