import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const tungsten: ContentSeed = {
  symbol: "W",
  summary:
    "금속 중 녹는점이 가장 높고 단단해 초경합금 공구에 주로 쓰는 금속. 광산 생산의 약 80%가 중국이다",
  priceDrivers: [
    "중국 공급과 수출 통제: 2025년 2월 중국이 일부 텅스텐 품목을 수출 통제하자 로테르담 정광 값이 연중 266달러에서 551달러(mtu)로 뛰었고(USGS), 차트의 한국 텅스텐산염(APT) 수입 단가도 2025년 kg당 약 50달러에서 2026년 약 180달러로 올랐다(관세청)",
    "미국의 대중 관세와 공급망 재편: 2024년 말 중국산 텅스텐 제품 관세를 50%로 올렸다",
    "초경합금 공구 수요: 금속가공·건설·광업·석유가스 시추 경기",
    "중국 밖 신규 광산: 카자흐스탄 Boguty, 한국 상동 등",
  ],
  production: {
    year: 2025,
    basis: "광산 생산(텅스텐 함량, 추정)",
    unit: "t",
    worldTotal: 85_000,
    countries: [
      ["CN", 67_000],
      ["VN", 3_000],
      ["KZ", 2_400],
      ["KP", 2_000],
      ["RU", 2_000],
    ],
  },
  usage: {
    // USGS는 미국 소비의 약 60%가 초경합금이라고만 적고 나머지(합금·특수강, 전기·전자 부품, 화학)는 나누지 않는다.
    year: 2025,
    shares: { "cemented-carbide": 60 },
  },
  exposures: [
    {
      stock: S.almonty,
      relation: "producer",
      intensity: "high",
      rationale:
        "강원도 상동 텅스텐 광산을 개발하고 포르투갈 Panasqueira 광산을 운영하는 텅스텐 전문 광산 기업",
    },
    {
      stock: S.kennametal,
      relation: "consumer",
      intensity: "high",
      rationale:
        "텅스텐 카바이드 절삭공구·내마모 부품을 만든다. 텅스텐 분말이 주원료라 원료값이 원가를 크게 흔든다",
    },
    {
      stock: S.yg1,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "초경 엔드밀·드릴 등 절삭공구를 만드는 국내 기업으로 초경합금 원료인 텅스텐을 사서 쓴다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Tungsten — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-tungsten.pdf",
    '한국 텅스텐산염(APT) 수입 단가: 관세청 수출입무역통계, 공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)" HS 2841800000 — https://www.data.go.kr/data/15100475/openapi.do',
  ],
}
