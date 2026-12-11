import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const silver: ContentSeed = {
  symbol: "Ag",
  summary: "귀금속이면서 태양광·전자부품 수요가 절반을 넘는 산업금속",
  priceDrivers: [
    "금값: 투자 수요가 금을 따라 움직인다",
    "태양광 패널 설치량과 셀 1장당 은 사용량",
    "광산 공급: 대부분 납·아연·구리 광산의 부산물이라 은값만으로 늘리기 어렵다",
    "ETF와 실물 투자 수요",
  ],
  production: {
    year: 2025,
    basis: "광산 생산",
    unit: "t",
    worldTotal: 26_000,
    countries: [
      ["MX", 6_300],
      ["PE", 3_600],
      ["CN", 3_400],
      ["BO", 1_500],
      ["CL", 1_400],
    ],
  },
  usage: {
    year: 2025,
    shares: {
      electronics: 23.3,
      solar: 16.5,
      jewelry: 20.4,
      investment: 19.3,
      other: 20.5,
    },
  },
  exposures: [
    {
      stock: STOCKS.kodexSilverFutures,
      relation: "tracker",
      intensity: "high",
      rationale: "COMEX 은 선물을 따라가는 환헤지형 ETF",
    },
    {
      stock: STOCKS.slv,
      relation: "tracker",
      intensity: "high",
      rationale: "은괴를 보관하며 은 현물 가격을 따라가는 세계 최대 은 ETF",
    },
    {
      stock: STOCKS.panAmericanSilver,
      relation: "producer",
      intensity: "high",
      rationale: "중남미에서 은·금 광산을 운영하는 대형 은 생산 기업",
    },
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "medium",
      rationale:
        "아연·납 제련 부산물로 은을 대량 회수한다. 은 판매가 매출에서 적지 않은 몫이다",
    },
    {
      stock: STOCKS.hanwhaSolutions,
      relation: "consumer",
      intensity: "low",
      rationale:
        "큐셀 부문이 태양광 셀을 만든다. 셀 전극에 은 페이스트가 들어간다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Silver — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-silver.pdf",
    "용도 비중: Silver Institute, World Silver Survey 2026(장신구는 은식기 포함, ETP 유입 제외) — https://silverinstitute.org/wp-content/uploads/2026/04/World-Silver-Survey-2026.pdf",
  ],
}
