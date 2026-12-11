import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const cocoa: ContentSeed = {
  slug: "cocoa",
  summary:
    "초콜릿의 원료. 코트디부아르와 가나가 세계 생산의 절반가량을 차지한다",
  priceDrivers: [
    "코트디부아르·가나 작황: 2023/24 세계 생산이 전년보다 13% 줄며(ICCO) 가격이 사상 최고로 뛰었다",
    "병해(카카오 부종 바이러스)와 늙은 나무: 서아프리카 생산 회복을 늦춘다",
    "두 나라 정부의 농가 수매가 결정과 선판매 물량",
    "분쇄량(그라인딩): 비싼 원두가 초콜릿 수요를 줄인다",
  ],
  production: {
    year: 2023,
    basis: "2023/24 코코아 연도 원두 생산(ICCO 추정)",
    unit: "천 t",
    worldTotal: 4_368,
    countries: [
      ["CI", 1_674],
      ["GH", 449],
      ["EC", 419],
      ["NG", 350],
      ["CM", 320],
    ],
  },
  usage: {
    // ICCO는 소비를 분쇄량으로 집계한다. 분쇄한 코코아 매스·버터·파우더는 대부분 초콜릿·식품 원료다.
    year: 2023,
    shares: { food: 100 },
  },
  exposures: [
    {
      stock: S.dba,
      relation: "tracker",
      intensity: "low",
      rationale:
        "코코아 선물을 담는 농산물 펀드. 코코아는 일부다. 코코아만 따라가는 상장 상품은 찾지 못했다",
    },
    {
      stock: S.hershey,
      relation: "consumer",
      intensity: "high",
      rationale: "매출 대부분이 초콜릿 과자다. 코코아값이 원가를 크게 좌우한다",
    },
    {
      stock: S.mondelez,
      relation: "consumer",
      intensity: "medium",
      rationale: "밀카·캐드버리 등 초콜릿을 만든다. 비스킷 사업이 섞여 있다",
    },
    {
      stock: S.lotteWellfood,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "가나초콜릿·빼빼로 등 초콜릿 제품을 만든다. 빙과·제빵이 섞여 있다",
    },
    {
      stock: S.orion,
      relation: "consumer",
      intensity: "medium",
      rationale: "초코파이 등 초콜릿을 쓰는 과자를 만든다",
    },
  ],
  sources: [
    "ICCO, Quarterly Bulletin of Cocoa Statistics, Vol. LI No. 2(2025-05-30), Production of cocoa beans — https://www.icco.org/wp-content/uploads/Production_QBCS-LI-No.-2.pdf",
    "2024/25 나라별 생산은 무료 공개 표를 찾지 못했다(같은 해 세계 생산 추정은 4,728천 t, ICCO 2026-02 분기 보고) — https://www.icco.org/february-2026-quarterly-bulletin-of-cocoa-statistics/",
  ],
}
