import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { MINOR_METALS_STOCKS as S } from "./stocks"

export const antimony: ContentSeed = {
  symbol: "Sb",
  summary:
    "납·금 광석과 함께 캐는 준금속. 난연제와 납축전지·탄약용 납 합금에 쓰고 광산 생산의 85%가 중국·러시아·타지키스탄이다",
  priceDrivers: [
    "가격 기준: 한국 수입 단가(CIF)는 안티몬 괴·가루의 운임·보험료 포함 달러 도착가라 국제 시세 외에 수입처 구성과 운임에도 움직인다",
    "중국 수출 통제: 2024년 8월 수출 허가제, 12월 대미 수출 금지 뒤 미국 가격이 2025년 평균 파운드당 25달러로 2024년의 두 배를 넘었다(USGS)",
    "광산 공급: 중국 광산은 품위가 낮아지고 있어 미얀마·러시아·타지키스탄 원료에 기대고, 신규 광산은 미국(아이다호·몬태나) 등에서 막 시작했다",
    "국방 수요: 탄약·군수 소재에 쓰여 미국 정부가 국내 광산·제련에 자금을 대고 비축을 늘린다",
    "난연제 수요: 플라스틱·전선 피복·섬유의 난연제(삼산화안티몬)",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(안티몬 함량, 미국 제외 추정)",
    unit: "t",
    worldTotal: 110_000,
    countries: [
      ["CN", 40_000],
      ["RU", 32_000],
      ["TJ", 22_000],
      ["BO", 5_000],
      ["MM", 4_500],
      ["TR", 3_000],
    ],
  },
  usage: {
    // USGS는 미국 소비만 나눈다(MCS 2025, 2024년): 금속 제품(납축전지용 납 합금·탄약) 40%, 난연제 39%,
    // 비금속 제품(세라믹·유리·고무) 21%. 금속 제품을 합금으로, 비금속 제품을 세라믹·유리로 둔다.
    year: 2024,
    shares: { alloys: 40, "flame-retardants": 39, "ceramics-glass": 21 },
  },
  exposures: [
    {
      stock: S.usAntimony,
      relation: "producer",
      intensity: "high",
      rationale:
        "몬태나에서 수입 원료로 안티몬 금속·산화물을 만드는 미국 유일의 1차 제련 기업이고 2025년 광산 채굴도 시작했다. 매출 대부분이 안티몬이다",
    },
    {
      stock: S.perpetua,
      relation: "producer",
      intensity: "low",
      rationale:
        "아이다호 Stibnite 금·안티몬 광산을 개발 중이다(2025년 10월 착공, 미 국방부 지원). 아직 생산 전이고 가치는 금이 더 크다",
    },
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "low",
      rationale:
        "아연·납 제련 부산물로 안티몬을 회수하는 국내 유일 생산자로 2025년 미국 수출을 시작했다. 3분기 누계 판매액 약 2,500억 원으로 전체 매출에서는 작다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Antimony — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-antimony.pdf",
    "USGS, Mineral Commodity Summaries 2025: Antimony(용도 비중) — https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-antimony.pdf",
    "USGS, 2022 Minerals Yearbook: Antimony — https://pubs.usgs.gov/myb/vol1/2022/myb1-2022-antimony.pdf",
    "고려아연 전략광물 판매: 더팩트, 2025-11 — https://news.tf.co.kr/read/economy/2260304.htm",
  ],
}
