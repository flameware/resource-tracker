import { TECH_ALLOY_PGM_STOCKS } from "../b-grade-tech-alloy-pgm/stocks"
import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { MINOR_METALS_STOCKS as S } from "./stocks"

export const germanium: ContentSeed = {
  symbol: "Ge",
  summary:
    "아연 제련 잔재와 석탄재에서 회수하는 준금속. 광섬유·적외선 렌즈·위성 태양전지에 쓰고 정제 생산 대부분이 중국이다",
  priceDrivers: [
    "가격 기준: 한국 수입 단가(CIF)는 운임·보험료 포함 달러 도착가다. 한국 수입량이 2025년 200kg 남짓으로 작아 빈 달이 많고 한 건의 거래에 단가가 크게 흔들린다",
    "중국 수출 통제: 2023년 8월 수출 허가제, 2024년 12월 대미 수출 금지 뒤 2025년 1~9월 중국의 게르마늄 금속 수출이 7,520kg으로 1년 전(18,787kg)의 절반 아래로 줄었다(USGS)",
    "가격 급등: 유럽 게르마늄 금속 값이 2025년 1월 kg당 3,150달러에서 10월 5,380달러로 올랐다(USGS)",
    "부산물·재활용 공급: 아연 제련과 석탄재에서만 나오고 세계 소비의 약 30%를 재활용으로 채운다",
    "국방·통신 수요: 적외선 열화상 렌즈, 데이터센터 광섬유, 위성용 태양전지 기판",
  ],
  production: {
    // 2021년부터 USGS가 나라별 생산을 내지 않아 추정치가 남은 마지막 해(2020)를 쓴다.
    // 나머지 40,000kg은 벨기에·캐나다·독일 등이고 미국은 빠져 있다.
    year: 2020,
    basis: "정제 생산(추정)",
    unit: "kg",
    worldTotal: 140_000,
    countries: [
      ["CN", 95_000],
      ["RU", 5_000],
    ],
  },
  usage: {
    // USGS가 세계 용도 비중을 마지막으로 낸 MCS 2016(2015년 추정). 전자·태양광 15%는 전자로 두고 기타 15%는 뺀다.
    year: 2015,
    shares: {
      "fiber-optics": 30,
      "infrared-optics": 20,
      chemicals: 20,
      electronics: 15,
    },
  },
  exposures: [
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "low",
      rationale:
        "온산제련소에 1,400억 원을 들여 게르마늄 설비(2028년 연 12t 목표)를 짓고 록히드마틴과 공급 양해각서를 맺었다. 아직 생산 전이고 매출은 아연·연·귀금속이 대부분이다",
    },
    {
      stock: S.taihanFiberoptics,
      relation: "consumer",
      intensity: "low",
      rationale:
        "광섬유 모재와 광섬유·광케이블을 만든다. 모재 코어에 사염화게르마늄을 넣지만 원가에서 차지하는 몫은 작다",
    },
    {
      stock: TECH_ALLOY_PGM_STOCKS.corning,
      relation: "consumer",
      intensity: "low",
      rationale:
        "세계 최대급 광섬유 제조사로 코어 도핑에 게르마늄 화합물을 쓴다. 광통신은 전체 매출의 일부다",
    },
    {
      stock: S.coherent,
      relation: "consumer",
      intensity: "low",
      rationale:
        "게르마늄 렌즈·창을 포함한 적외선 광학 부품을 만든다. 회사 매출은 광통신 부품과 레이저가 대부분이다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Germanium — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-germanium.pdf",
    "USGS, 2023 Minerals Yearbook: Germanium(표 1 나라별 정제 생산) — https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-germanium.pdf",
    "USGS, Mineral Commodity Summaries 2020: Germanium(재활용 약 30%) — https://pubs.usgs.gov/periodicals/mcs2020/mcs2020-germanium.pdf",
    "USGS, Mineral Commodity Summaries 2016: Germanium(세계 용도 비중) — https://webharvest.gov/congress115th/20181203194614/https:/minerals.usgs.gov/minerals/pubs/commodity/germanium/mcs-2016-germa.pdf",
    "고려아연 게르마늄 사업: 더팩트, 2025-11 — https://news.tf.co.kr/read/economy/2260304.htm",
  ],
}
