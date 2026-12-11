import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { MINOR_METALS_STOCKS as S } from "./stocks"

export const indium: ContentSeed = {
  symbol: "In",
  summary:
    "아연 제련의 부산물로 나오며 대부분 디스플레이 투명 전극(ITO)에 쓰는 금속. 정제 생산의 70%가 중국이고 한국이 2위다",
  priceDrivers: [
    "가격 기준: 한국 수입 단가(CIF)는 운임·보험료를 포함한 달러 도착가라 국제 시세 외에 수입처 구성과 운임에도 움직인다",
    "중국 수출 통제: 2025년 2월 인듐을 수출 통제 품목에 넣었고, 2024년 9월~2025년 9월 미가공 인듐 수출이 1년 전보다 72% 줄었다(USGS)",
    "부산물 공급: 아연 제련에서만 회수해 인듐 값만 보고 생산을 늘리기 어렵다",
    "디스플레이·광통신 수요: ITO가 소비의 대부분이고, 5G·AI 데이터센터 광통신의 인화인듐(InP) 레이저·수신기가 수요를 늘린다",
  ],
  production: {
    year: 2025,
    basis: "정제 인듐 생산(추정)",
    unit: "t",
    worldTotal: 1_100,
    countries: [
      ["CN", 760],
      ["KR", 180],
      ["JP", 65],
      ["CA", 40],
      ["FR", 21],
      ["BE", 19],
    ],
  },
  usage: {
    // USGS 광물연보 2022가 Data Bridge Market Research(2023)를 인용한 세계 용도.
    // 반도체 소재 10%와 열 계면 소재 5%를 전자로 합친다.
    year: 2022,
    shares: {
      displays: 61,
      electronics: 15,
      solar: 8,
      solder: 7,
      alloys: 6,
      batteries: 3,
    },
  },
  exposures: [
    {
      stock: STOCKS.koreaZinc,
      relation: "producer",
      intensity: "low",
      rationale:
        "온산제련소에서 아연을 제련하며 인듐을 회수하는 국내 유일 생산자다. 2025년 3분기 누계 인듐 판매액은 약 400억 원으로 전체 매출에서는 작다",
    },
    {
      stock: S.lgDisplay,
      relation: "consumer",
      intensity: "low",
      rationale:
        "LCD·OLED 패널의 투명 전극에 ITO를 쓴다. 패널 원가에서 인듐이 차지하는 몫은 작다",
    },
    {
      stock: S.coherent,
      relation: "consumer",
      intensity: "low",
      rationale:
        "인화인듐(InP) 기판으로 광통신용 레이저·수신기를 만든다. 인듐은 기판 원료지만 부품 원가에서는 작다",
    },
    {
      stock: S.lumentum,
      relation: "consumer",
      intensity: "low",
      rationale:
        "데이터센터·통신용 InP 레이저 칩을 만든다. 인듐 값보다 광통신 수요의 영향이 훨씬 크다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Indium — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-indium.pdf",
    "USGS, 2022 Minerals Yearbook: Indium — https://pubs.usgs.gov/myb/vol1/2022/myb1-2022-indium.pdf",
    "고려아연 전략광물 판매: 더팩트, 2025-11 — https://news.tf.co.kr/read/economy/2260304.htm",
  ],
}
