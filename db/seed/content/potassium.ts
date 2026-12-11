import { STOCKS } from "./stocks"
import type { ContentSeed } from "./types"

export const potassium: ContentSeed = {
  symbol: "K",
  summary:
    "작물에 꼭 필요한 3대 비료 성분. 가격은 염화칼륨(포타시) 시세로 본다",
  priceDrivers: [
    "곡물 가격과 농가 소득: 곡물값이 오르면 비료를 더 많이 쓴다",
    "공급 집중: 캐나다·러시아·벨라루스가 세계 생산의 60% 이상을 차지한다",
    "러시아·벨라루스 제재와 물류 경로",
    "중국·인도의 연간 수입 계약 가격",
  ],
  production: {
    year: 2025,
    basis: "포타시 광산 생산(K2O 환산)",
    unit: "천 t K2O",
    worldTotal: 49_000,
    countries: [
      ["CA", 15_000],
      ["RU", 10_000],
      ["CN", 6_300],
      ["BY", 6_000],
      ["DE", 3_000],
    ],
  },
  usage: {
    year: 2025,
    shares: { fertilizer: 85, chemicals: 15 },
  },
  exposures: [
    {
      stock: STOCKS.nutrien,
      relation: "producer",
      intensity: "high",
      rationale: "캐나다 서스캐처원에서 포타시를 캐는 세계 최대 생산 기업",
    },
    {
      stock: STOCKS.mosaic,
      relation: "producer",
      intensity: "medium",
      rationale:
        "캐나다·미국에서 포타시를 생산한다. 인산 비료 사업과 비중이 비슷하다",
    },
    {
      stock: STOCKS.icl,
      relation: "producer",
      intensity: "medium",
      rationale:
        "사해와 스페인에서 포타시를 생산한다. 특수 화학 사업이 섞여 있다",
    },
    {
      stock: STOCKS.namhaeChemical,
      relation: "consumer",
      intensity: "medium",
      rationale: "염화칼륨을 수입해 복합비료를 만든다",
    },
    {
      stock: STOCKS.chobi,
      relation: "consumer",
      intensity: "medium",
      rationale: "원예·작물용 비료를 만든다. 칼륨 원료를 수입에 의존한다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Potash — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-potash.pdf",
    "용도 비중: USGS MCS 2026 Potash의 세계 비료용 소비(4,160만 t K2O)를 세계 생산으로 나눈 근삿값",
  ],
}
