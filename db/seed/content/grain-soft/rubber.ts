import type { ContentSeed } from "../types"
import { GRAIN_SOFT_STOCKS as S } from "./stocks"

export const rubber: ContentSeed = {
  slug: "rubber",
  summary: "고무나무 수액에서 얻는 탄성 소재. 대부분 타이어에 쓴다",
  priceDrivers: [
    "태국·인도네시아·베트남 작황: 우기·가뭄과 병해가 채취량을 바꾼다",
    "중국 자동차·타이어 생산: 중국이 최대 소비국이다",
    "유가: 석유로 만드는 합성고무와 서로 대체된다",
    "EU 산림파괴 규정(EUDR) 같은 공급망 규제",
  ],
  production: {
    year: 2024,
    basis: "천연고무 생산",
    unit: "t",
    worldTotal: 14_829_085,
    countries: [
      ["TH", 4_789_042],
      ["ID", 2_262_088],
      ["CI", 1_686_599],
      ["VN", 1_327_473],
      ["CN", 877_600],
    ],
  },
  usage: {
    // 공공 기관 통계를 찾지 못해 타이어 업계 단체(WBCSD 타이어 산업 프로젝트)의 근삿값을 쓴다.
    year: 2018,
    shares: { tires: 70 },
  },
  exposures: [
    {
      stock: S.hankookTire,
      relation: "consumer",
      intensity: "medium",
      rationale:
        "타이어 원가에서 천연고무 비중이 크다. 고무값이 오르면 마진이 줄어든다",
    },
    {
      stock: S.kumhoTire,
      relation: "consumer",
      intensity: "medium",
      rationale: "타이어를 만든다. 천연고무가 주요 원재료다",
    },
    {
      stock: S.nexenTire,
      relation: "consumer",
      intensity: "medium",
      rationale: "타이어를 만든다. 천연고무가 주요 원재료다",
    },
    {
      stock: S.goodyear,
      relation: "consumer",
      intensity: "medium",
      rationale: "미국 최대 타이어 기업. 천연고무가 주요 원재료다",
    },
  ],
  sources: [
    "FAO, FAOSTAT Production: Crops and livestock products(Natural rubber in primary forms, 2024) — https://www.fao.org/faostat/en/#data/QCL",
    "용도 비중: WBCSD, Launching the Global Platform for Sustainable Natural Rubber(2018-10-09), 타이어 산업이 세계 천연고무의 약 70%를 쓴다 — https://www.wbcsd.org/news/launching-the-global-platform-for-sustainable-natural-rubber/",
  ],
}
