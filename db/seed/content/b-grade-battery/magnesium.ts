import { STOCKS } from "../stocks"
import type { ContentSeed } from "../types"
import { BATTERY_STOCKS as S } from "./stocks"

export const magnesium: ContentSeed = {
  symbol: "Mg",
  summary:
    "구조용 금속 중 가장 가벼운 금속. 자동차 부품 주조와 알루미늄 합금에 쓰고, 중국이 생산의 86%를 맡는다",
  priceDrivers: [
    "중국 생산: 세계 제련 생산의 86%를 차지해 중국 공장의 정비·감산이 수출 가격을 움직인다(USGS)",
    "자동차 경량화 수요: 다이캐스팅 부품이 가장 큰 쓰임이다",
    "알루미늄 합금 생산과 재활용 마그네슘의 대체",
    "한국은 전량 수입: 2025년 마그네슘 괴 수입량의 99.9%가 중국산이라 차트의 한국 수입 단가는 중국 수출 가격을 따른다(관세청)",
  ],
  production: {
    year: 2025,
    basis: "1차 제련 생산(추정)",
    unit: "천 t",
    worldTotal: 1_100,
    countries: [
      ["CN", 950],
      ["RU", 60],
      ["BR", 20],
      ["IL", 20],
      ["TR", 15],
    ],
  },
  usage: {
    // 세계 용도 비중은 무료 공개 표를 찾지 못해 USGS의 미국 1차 마그네슘 소비 비중을 쓴다.
    // 주조 69%를 다이캐스팅, 알루미늄 합금 15%를 합금, 철강 탈황 9%를 철강으로 둔다. 기타 7%는 뺀다.
    year: 2025,
    shares: { "die-casting": 69, alloys: 15, steel: 9 },
  },
  exposures: [
    {
      stock: S.hallaCast,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "마그네슘·알루미늄 다이캐스팅으로 자동차·전자 부품을 만든다. 알루미늄 부품이 섞여 있다",
    },
    {
      stock: STOCKS.joilAluminium,
      relation: "consumer",
      intensity: "low",
      rationale:
        "알루미늄 판재를 만든다. 마그네슘은 합금 첨가 원소로 들어가 원가 몫이 작다",
    },
    {
      stock: STOCKS.alcoa,
      relation: "consumer",
      intensity: "low",
      rationale:
        "알루미늄 합금에 마그네슘을 첨가한다. 미국에 상장된 마그네슘 생산 기업이나 추종 상품은 찾지 못했다",
    },
  ],
  sources: [
    "USGS, Mineral Commodity Summaries 2026: Magnesium Metal — https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-magnesium-metal.pdf",
    '한국 수입 단가·수입처: 관세청 수출입무역통계, 공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)" HS 8104110000 — https://www.data.go.kr/data/15100475/openapi.do',
  ],
}
