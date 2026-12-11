import { ENERGY_STOCKS } from "./stocks-energy"
import type { ContentSeed } from "./types"

export const timber: ContentSeed = {
  slug: "timber",
  summary: "건축·가구·종이의 원료. 가격은 말레이시아산 제재목 시세로 본다",
  priceDrivers: [
    "미국·중국의 주택 착공과 건설 경기",
    "산불·병충해와 벌채 규제에 따른 원목 공급 변화",
    "러시아산 목재 수출 제한 등 무역 규제",
    "펄프 가격과 종이·포장재 수요",
  ],
  production: {
    year: 2024,
    basis: "산업용 원목 생산(땔감 제외)",
    unit: "천 m3",
    worldTotal: 1_955_738,
    countries: [
      ["US", 319_085],
      ["BR", 199_679],
      ["RU", 193_121],
      ["CN", 190_918],
      ["CA", 114_879],
    ],
  },
  usage: {
    // 세계 원목 생산을 용도별로 나눈 근삿값: 땔감 → 바이오에너지, 제재·합판용 원목 → 건설,
    // 펄프용 원목 → 펄프·제지. 나머지 4%는 기타 산업용 원목이다.
    year: 2024,
    shares: { bioenergy: 49.9, construction: 28.2, "pulp-paper": 17.9 },
  },
  exposures: [
    {
      stock: ENERGY_STOCKS.weyerhaeuser,
      relation: "producer",
      intensity: "high",
      rationale:
        "미국 최대 산림 보유 리츠. 숲에서 원목을 베어 팔고 제재목·합판도 만든다",
    },
    {
      stock: ENERGY_STOCKS.woodEtf,
      relation: "producer",
      intensity: "medium",
      rationale: "세계 산림·목재·제지 기업에 투자하는 ETF",
    },
    {
      stock: ENERGY_STOCKS.dongwha,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "원목과 목재 칩으로 파티클보드·MDF를 만든다. 2차전지 전해액 사업도 있다",
    },
    {
      stock: ENERGY_STOCKS.moorimPnp,
      relation: "consumer",
      intensity: "low",
      rationale:
        "국산 원목·칩으로 펄프를 만들어 종이까지 생산한다. 실적은 펄프 가격에 더 민감하다",
    },
  ],
  sources: [
    "FAO, FAOSTAT Forestry Production and Trade(2026-04 판): Industrial roundwood·Wood fuel·Sawlogs and veneer logs·Pulpwood 생산 — https://www.fao.org/faostat/en/#data/FO",
  ],
}
