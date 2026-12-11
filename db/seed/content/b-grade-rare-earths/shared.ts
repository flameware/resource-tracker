import type { ExposureSeed, ProductionSeed, UsageSeed } from "../types"
import { RARE_EARTH_STOCKS as S } from "./stocks"

// USGS는 희토류 광산 생산을 원소별로 나누지 않고 희토류 산화물(REO) 합계로만 낸다.
// 그래서 네 원소가 같은 표를 쓴다. IEA GCMO 2025도 중희토류(Dy·Tb)는 미얀마 비중(약 45%)만 낸다.
export const RARE_EARTH_MINE_PRODUCTION: ProductionSeed = {
  year: 2025,
  basis: "희토류 전체 광산 생산(REO 환산, 원소별 통계 없음)",
  unit: "t",
  worldTotal: 390_000,
  countries: [
    ["CN", 270_000],
    ["US", 51_000],
    ["AU", 29_000],
    ["MM", 22_000],
    ["TH", 4_800],
  ],
}

// IEA는 자석용 희토류(Nd·Pr·Dy·Tb)를 묶어 수요를 낸다. 2024년 영구자석이 60%다.
// 나머지(산업 설비·유리·세라믹·반도체·촉매)는 나눈 비중이 없어 넣지 않는다.
export const MAGNET_RARE_EARTH_USAGE: UsageSeed = {
  year: 2024,
  shares: { "permanent-magnets": 60 },
}

export const RARE_EARTH_TRACKERS: readonly ExposureSeed[] = [
  {
    stock: S.remx,
    relation: "tracker",
    intensity: "low",
    rationale:
      "MVIS 글로벌 희토류·전략금속 지수를 따르는 광산주 ETF. 리튬 등 다른 전략금속 기업이 섞여 있고 희토류값을 직접 따르지는 않는다",
  },
  {
    stock: S.plusRareEarth,
    relation: "tracker",
    intensity: "low",
    rationale:
      "REMX와 같은 MVIS 글로벌 희토류·전략금속 지수를 따르는 국내 ETF(환헤지 없음). 희토류값만 따르는 상장 상품은 찾지 못했다",
  },
]

// 네오디뮴·프라세오디뮴은 NdPr 산화물로 함께 분리·판매되고 같은 자석에 들어가 노출이 같다.
export const NDPR_EXPOSURES: readonly ExposureSeed[] = [
  {
    stock: S.mpMaterials,
    relation: "producer",
    intensity: "high",
    rationale:
      "미국 Mountain Pass 광산에서 캐고 분리한 NdPr 산화물이 주력이다. 2025년 7월 미 국방부가 NdPr 최저가격 kg당 110달러를 10년 약정했다",
  },
  {
    stock: S.energyFuels,
    relation: "producer",
    intensity: "low",
    rationale:
      "유타 White Mesa 공장에서 2024년부터 모나자이트로 NdPr 산화물을 분리한다. 매출의 중심은 우라늄이다",
  },
  {
    stock: S.poscoInternational,
    relation: "producer",
    intensity: "low",
    rationale:
      "2026년 미국 ReElement와 Nd·Pr·Dy·Tb 산화물 분리정제 합작(연 6,000t 목표, 2028년 양산)을 맺었다. 아직 생산 전이고 매출 대부분은 무역·에너지다",
  },
  {
    stock: S.novatech,
    relation: "consumer",
    intensity: "medium",
    rationale:
      "네오디뮴(NdFeB) 자석으로 스마트기기·자동차용 자석 부품을 만든다. 자석 원료값이 원가에 바로 걸린다",
  },
  {
    stock: S.usaRareEarth,
    relation: "consumer",
    intensity: "medium",
    rationale:
      "미국 오클라호마 Stillwater에서 네오디뮴 소결 자석을 만든다(2026년 상업 생산 시작). 텍사스 Round Top 광산은 개발 단계다",
  },
  ...RARE_EARTH_TRACKERS,
]

// 디스프로슘·테르븀은 고온용 네오디뮴 자석의 첨가 원소다. 중국 밖 분리 생산은 아직 시범 단계라 노출이 약하다.
export const HEAVY_EXPOSURES: readonly ExposureSeed[] = [
  {
    stock: S.mpMaterials,
    relation: "producer",
    intensity: "low",
    rationale:
      "Mountain Pass에 중희토류 분리 설비를 짓고 있다(2025년 국방부 대출 1억 5천만 달러). 지금 매출은 NdPr 중심이다",
  },
  {
    stock: S.energyFuels,
    relation: "producer",
    intensity: "low",
    rationale:
      "White Mesa 공장에서 2025년 Dy·Tb 산화물을 시범 생산했고 이르면 2026년 4분기 상업 생산을 목표로 한다. 매출의 중심은 우라늄이다",
  },
  {
    stock: S.poscoInternational,
    relation: "producer",
    intensity: "low",
    rationale:
      "미국 ReElement와 Dy·Tb 등 희토류 산화물 분리정제 합작을 추진한다(2028년 양산 목표). 아직 생산 전이다",
  },
  {
    stock: S.novatech,
    relation: "consumer",
    intensity: "low",
    rationale:
      "네오디뮴 자석 부품을 만든다. 디스프로슘·테르븀은 내열 등급 자석에만 조금 들어간다",
  },
  {
    stock: S.usaRareEarth,
    relation: "consumer",
    intensity: "low",
    rationale:
      "네오디뮴 소결 자석을 만들어 내열 등급에 Dy·Tb를 쓴다. 중희토류가 많은 Round Top 광산은 개발 단계다",
  },
  ...RARE_EARTH_TRACKERS,
]

export const RARE_EARTH_SOURCES = [
  "생산국 비중·가격·수출 통제: USGS, Mineral Commodity Summaries 2026: Rare Earths — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf",
  "정제 집중·용도 비중: IEA, Global Critical Minerals Outlook 2025(2025-05), Outlook for rare earth elements — 2024년 자석용 희토류 수요의 60%가 영구자석, 자석용 희토류 정제 상위 3개국 97%·중국 91%, 세계 희토류 정제 생산 중 Lynas(말레이시아) 4%·미국 1% — https://www.iea.org/reports/global-critical-minerals-outlook-2025",
  "MP Materials 8-K Ex.99.1(2025-07-10): 국방부 NdPr 최저가격 kg당 110달러(10년), 중희토류 분리 설비 1억 5천만 달러 대출 — https://www.sec.gov/Archives/edgar/data/1801368/000119312525157310/d43796dex991.htm",
  "Energy Fuels 보도자료(2025-07-17): White Mesa 공장 Dy·Tb 시범 생산, 이르면 2026년 4분기 상업 생산 — https://www.newswire.ca/news-releases/energy-fuels-now-producing-heavy-rare-earth-element-oxides-805510806.html",
  "포스코그룹 뉴스룸(2026-05-22): 포스코인터내셔널·ReElement 미국 희토류 분리정제 합작(Nd·Pr·Dy·Tb 산화물, 2028년 양산 목표) — https://newsroom.posco.com/kr/?p=130257",
] as const

// 네오디뮴·프라세오디뮴 차트는 같은 금속 영구자석 수입 단가다.
export const NDPR_SOURCES = [
  ...RARE_EARTH_SOURCES,
  '한국 금속 영구자석 수입 단가·수입처: 관세청 수출입무역통계, 공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)" HS 8505119000 — https://www.data.go.kr/data/15100475/openapi.do',
] as const

export const HEAVY_RARE_EARTH_SOURCES = [
  ...RARE_EARTH_SOURCES,
  "중희토류 가격·수입처·분리 현황: USGS, Mineral Commodity Summaries 2026: Rare Earths (Heavy) — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths-heavy.pdf",
] as const
