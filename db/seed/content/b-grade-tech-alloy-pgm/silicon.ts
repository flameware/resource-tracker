import type { ContentSeed } from "../types"
import { TECH_ALLOY_PGM_STOCKS as S } from "./stocks"

export const silicon: ContentSeed = {
  symbol: "Si",
  summary:
    "규석을 전기로에서 녹여 만드는 금속. 알루미늄 합금·실리콘 수지·태양광 폴리실리콘의 원료다",
  priceDrivers: [
    "중국 생산: 세계 규소 소재 생산의 80% 가까이를 차지한다(USGS)",
    "태양광 폴리실리콘 수요와 재고: 2025년 공급 과잉으로 북서유럽 금속규소 값은 2024년보다 약 8%(IMF), 미국 값은 약 21%(USGS) 내렸다. 미국은 중국산 금속규소 반덤핑 관세(1991년부터)로 유럽과 따로 움직인다",
    "알루미늄 합금(자동차 부품)과 실리콘 수지 화학 수요",
    "전기로 제련이라 전력 가격이 원가를 좌우한다",
    "무역 구제: 미국이 2025년 브라질·카자흐스탄·말레이시아산 페로실리콘에 반덤핑·상계관세를 매겼다",
  ],
  production: {
    // 페로실리콘(대부분 제강용)은 빼고 금속규소만 센다. 용도 비중도 금속규소 기준이다.
    year: 2025,
    basis: "금속규소 생산(규소 함량, 미국 제외 추정)",
    unit: "천 t",
    worldTotal: 4_600,
    countries: [
      ["CN", 4_000],
      ["BR", 180],
      ["NO", 130],
      ["FR", 68],
      ["AU", 47],
    ],
  },
  usage: {
    // BRGM/OFREMI 물질 카드(2024년 7월)가 CRU(2023)를 인용한 세계 금속규소 용도. 기준 연도가 따로 없어 인용 연도를 쓴다.
    // '태양광·전자' 35%를 태양광으로, '알루미늄 합금 등' 33%를 합금으로, 실리콘 수지 32%를 화학으로 둔다.
    year: 2023,
    shares: { solar: 35, alloys: 33, chemicals: 32 },
  },
  exposures: [
    {
      stock: S.ferroglobe,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국·유럽 등에서 금속규소·실리콘 합금을 만드는 대형 생산 기업으로, 매출 대부분이 규소 제품이다",
    },
    {
      stock: S.daqo,
      relation: "consumer",
      intensity: "high",
      rationale:
        "중국 폴리실리콘 생산 기업. 금속규소를 정제해 태양광용 폴리실리콘을 만든다",
    },
    {
      stock: S.ociHoldings,
      relation: "consumer",
      intensity: "high",
      rationale:
        "말레이시아 자회사(OCI TerraSolar)에서 금속규소로 태양광용 폴리실리콘을 만든다",
    },
    {
      stock: S.kcc,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "실리콘 수지 사업(모멘티브 인수)이 매출의 큰 몫이며, 실리콘 수지의 원료가 금속규소다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Silicon — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-silicon.pdf",
    "용도 비중: BRGM/OFREMI, Fiche substance Silicium métal (2024년 7월, CRU 2023 인용) — https://mineralinfo.fr/sites/default/files/2025-06/Fiche_Si_2024_publique_TA.pdf",
  ],
}
