/**
 * 비원소 자원 15개와 카테고리(#33). 모두 A등급이고 World Bank Pink Sheet `Monthly Prices` 시트의
 * 열 하나를 가격 지표로 쓴다. 열 이름은 2026-12-02 판 파일에서 확인했다(뒤의 `**`도 열 이름이다).
 *
 * 거래 단위는 Pink Sheet 단위 그대로다. kg 환산 계수는 거래 단위 하나의 질량(kg)이고, 질량
 * 환산이 어색한 천연가스(열량)와 목재(부피)는 비운다(용어집 'kg당 가격').
 *
 * 칼륨(염화칼륨)과 인(인광석)은 원소 자원의 대리 가격으로 이미 쓰므로 여기 두지 않는다.
 */
import type { CategorySeed } from "./catalog"

export const NON_ELEMENT_CATEGORIES = [
  { slug: "energy", nameKo: "에너지", sortOrder: 210 },
  { slug: "grain", nameKo: "곡물", sortOrder: 220 },
  { slug: "soft", nameKo: "소프트", sortOrder: 230 },
  { slug: "wood", nameKo: "목재", sortOrder: 240 },
  // 원소 카테고리 '비료 원료'(fertilizer: 칼륨·인·질소)와 따로 둔다 — 이쪽은 비료 제품이다.
  { slug: "fertilizer-product", nameKo: "비료", sortOrder: 250 },
] as const satisfies readonly CategorySeed[]

export type NonElementCategorySlug =
  (typeof NON_ELEMENT_CATEGORIES)[number]["slug"]

export type NonElementSeed = {
  slug: string
  nameKo: string
  nameEn: string
  category: NonElementCategorySlug
  /** Pink Sheet `Monthly Prices` 시트의 열 이름. */
  priceSeries: string
  benchmarkLabel: string
  tradeUnit: string
  kgPerUnit: number | null
}

const MT = { tradeUnit: "mt", kgPerUnit: 1000 } as const
const KG = { tradeUnit: "kg", kgPerUnit: 1 } as const

export const NON_ELEMENTS: readonly NonElementSeed[] = [
  {
    slug: "crude-oil",
    nameKo: "원유",
    nameEn: "Crude oil",
    category: "energy",
    priceSeries: "Crude oil, Brent",
    benchmarkLabel: "브렌트유 현물",
    tradeUnit: "bbl",
    // 브렌트 비중 약 0.83 × 158.987 L. 톤당 약 7.6배럴이다.
    kgPerUnit: 132,
  },
  {
    slug: "natural-gas",
    nameKo: "천연가스",
    nameEn: "Natural gas",
    category: "energy",
    priceSeries: "Natural gas, US",
    benchmarkLabel: "미국 헨리허브 현물",
    tradeUnit: "mmbtu",
    kgPerUnit: null,
  },
  {
    slug: "coal",
    nameKo: "석탄",
    nameEn: "Coal",
    category: "energy",
    priceSeries: "Coal, Australian",
    benchmarkLabel: "호주 뉴캐슬 발전용 석탄",
    ...MT,
  },
  {
    slug: "wheat",
    nameKo: "밀",
    nameEn: "Wheat",
    category: "grain",
    priceSeries: "Wheat, US HRW",
    benchmarkLabel: "미국 경질적색동계밀(HRW)",
    ...MT,
  },
  {
    slug: "corn",
    nameKo: "옥수수",
    nameEn: "Corn",
    category: "grain",
    priceSeries: "Maize",
    benchmarkLabel: "미국 2등급 황색 옥수수",
    ...MT,
  },
  {
    slug: "soybeans",
    nameKo: "대두",
    nameEn: "Soybeans",
    category: "grain",
    priceSeries: "Soybeans",
    benchmarkLabel: "미국산 대두 로테르담 도착가",
    ...MT,
  },
  {
    slug: "rice",
    nameKo: "쌀",
    nameEn: "Rice",
    category: "grain",
    priceSeries: "Rice, Thai 5%",
    benchmarkLabel: "태국 백미(쇄미 5%)",
    ...MT,
  },
  {
    slug: "sugar",
    nameKo: "설탕",
    nameEn: "Sugar",
    category: "soft",
    priceSeries: "Sugar, world",
    benchmarkLabel: "국제설탕협정(ISA) 원당",
    ...KG,
  },
  {
    slug: "coffee",
    nameKo: "커피",
    nameEn: "Coffee",
    category: "soft",
    priceSeries: "Coffee, Arabica",
    benchmarkLabel: "아라비카 원두",
    ...KG,
  },
  {
    slug: "cocoa",
    nameKo: "코코아",
    nameEn: "Cocoa",
    category: "soft",
    priceSeries: "Cocoa",
    benchmarkLabel: "국제코코아기구(ICCO) 원두",
    ...KG,
  },
  {
    slug: "cotton",
    nameKo: "면화",
    nameEn: "Cotton",
    category: "soft",
    priceSeries: "Cotton, A Index",
    benchmarkLabel: "Cotlook A 지수",
    ...KG,
  },
  {
    slug: "rubber",
    nameKo: "고무",
    nameEn: "Rubber",
    category: "soft",
    priceSeries: "Rubber, TSR20 **",
    benchmarkLabel: "천연고무 TSR20",
    ...KG,
  },
  {
    slug: "timber",
    nameKo: "목재",
    nameEn: "Timber",
    category: "wood",
    priceSeries: "Sawnwood, Malaysian",
    benchmarkLabel: "말레이시아산 제재목",
    tradeUnit: "m3",
    kgPerUnit: null,
  },
  {
    slug: "urea",
    nameKo: "요소",
    nameEn: "Urea",
    category: "fertilizer-product",
    priceSeries: "Urea",
    benchmarkLabel: "요소 중동 FOB",
    ...MT,
  },
  {
    slug: "dap",
    nameKo: "DAP",
    nameEn: "Diammonium phosphate",
    category: "fertilizer-product",
    priceSeries: "DAP",
    benchmarkLabel: "인산이암모늄(DAP) 현물",
    ...MT,
  },
]
