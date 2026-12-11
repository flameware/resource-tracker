/**
 * B등급 자원 14개의 공개 자료 기반 초기 가격(#37). 출처는 USGS Mineral Commodity Summaries
 * 2026(2026년 2월 발간)의 각 장 'Salient Statistics—United States' 표에 있는 가격 행이다.
 * 2021–2025년 연평균이고 2025년은 USGS 추정치(e)다.
 *
 * 2020년 값은 한 판 앞인 MCS 2025의 같은 행에서 가져와 `mcs2025`에 따로 둔다. 두 판이 2021–2024년을
 * 다르게 적으면 MCS 2026 값을 쓴다. 같은 가격 행이 MCS 2025에 없는 자원은 2020년 값을 비워 둔다
 * (갈륨은 MCS 2025가 고순도·저순도 수입 단가로 나눠 적어 행이 다르고, 프라세오디뮴은 행이 없다).
 *
 * 값은 USGS 표 그대로다. 단위도 USGS가 쓰는 것을 그대로 따른다. 다만 규소는 USGS가 센트/파운드로
 * 적으므로 100으로 나눠 달러/파운드로 적었다(월 가격은 달러로 적는다).
 *
 * 자원별 가격 지표·거래 단위·kg 환산 계수는 `catalog.ts`의 `ELEMENT_PRICING`에 있다.
 */

export const USGS_MCS_2026 = {
  name: "USGS Mineral Commodity Summaries 2026",
  url: "https://pubs.usgs.gov/periodicals/mcs2026/",
} as const

export const USGS_MCS_2025 = {
  name: "USGS Mineral Commodity Summaries 2025",
  url: "https://pubs.usgs.gov/periodicals/mcs2025/",
} as const

export type AnnualPriceSeed = {
  symbol: string
  /** MCS 2026의 장 PDF. */
  url: string
  /** 표의 가격 행 이름(USGS 원문). */
  usgsRow: string
  /** 연도 → 연평균(달러, 거래 단위당). MCS 2026 값. */
  annual: Record<number, number>
  /** MCS 2025에서 가져온 2020년 연평균과 그 장 PDF. */
  mcs2025?: { url: string; annual: Record<number, number> }
}

/** 2025년 값은 USGS 추정치다. */
export const ESTIMATED_YEAR = 2025

const chapter = (name: string) =>
  `https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-${name}.pdf`

const mcs2025 = (name: string, value2020: number) => ({
  url: `https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-${name}.pdf`,
  annual: { 2020: value2020 },
})

export const B_GRADE_PRICES: readonly AnnualPriceSeed[] = [
  {
    symbol: "Co",
    url: chapter("cobalt"),
    usgsRow: "Price, average, dollars per pound: U.S. spot, cathode",
    annual: { 2021: 24.21, 2022: 30.78, 2023: 17.2, 2024: 16.77, 2025: 21 },
    mcs2025: mcs2025("cobalt", 15.7),
  },
  {
    symbol: "Ga",
    url: chapter("gallium"),
    usgsRow: "Price, average unit value of imports, dollars per kilogram",
    annual: { 2021: 277, 2022: 432, 2023: 365, 2024: 439, 2025: 580 },
  },
  {
    symbol: "Li",
    url: chapter("lithium"),
    usgsRow:
      "Price, annual average-real, battery-grade lithium carbonate, dollars per metric ton",
    annual: {
      2021: 11_700,
      2022: 63_700,
      2023: 39_000,
      2024: 11_800,
      2025: 9_000,
    },
    // 실질가격이라 판마다 기준 연도가 다르다(MCS 2025는 2021–2023년을 14,200, 71,100, 41,300으로 적음).
    // MCS 2025의 2020년 값(10,100)은 이 값들과 기준이 맞지 않아 넣지 않는다.
  },
  {
    symbol: "Mg",
    url: chapter("magnesium-metal"),
    usgsRow: "Price, annual average: U.S. spot Western, dollars per pound",
    annual: { 2021: 3.53, 2022: 7.59, 2023: 4.98, 2024: 3.52, 2025: 3.2 },
    mcs2025: mcs2025("magnesium-metal", 2.48),
  },
  {
    symbol: "Mn",
    url: chapter("manganese"),
    usgsRow:
      "Price, average, manganese content, cost, insurance, and freight, China, dollars per metric ton unit (ore, 44% Mn)",
    annual: { 2021: 5.27, 2022: 5.97, 2023: 4.8, 2024: 5.53, 2025: 4.5 },
    mcs2025: mcs2025("manganese", 4.58),
  },
  {
    symbol: "Mo",
    url: chapter("molybdenum"),
    usgsRow:
      "Price, average, dollars per kilogram (U.S. molybdic oxide, 57% molybdenum content)",
    annual: { 2021: 35.62, 2022: 41.72, 2023: 54.32, 2024: 47.72, 2025: 51 },
    mcs2025: mcs2025("molybdenum", 19.19),
  },
  {
    symbol: "Pd",
    url: chapter("platinum-group"),
    usgsRow:
      "Price, dollars per troy ounce: Palladium (Engelhard unfabricated)",
    annual: {
      2021: 2_419.18,
      2022: 2_133.81,
      2023: 1_351.66,
      2024: 994.9,
      2025: 1_100,
    },
    mcs2025: mcs2025("platinum-group", 2_205.27),
  },
  {
    symbol: "Rh",
    url: chapter("platinum-group"),
    usgsRow: "Price, dollars per troy ounce: Rhodium (Engelhard unfabricated)",
    annual: {
      2021: 20_254.1,
      2022: 15_585,
      2023: 6_660.58,
      2024: 4_660.44,
      2025: 5_800,
    },
    mcs2025: mcs2025("platinum-group", 11_205.06),
  },
  {
    symbol: "Si",
    url: chapter("silicon"),
    // USGS 원값(센트/파운드): 220.31, 361.86, 179.69, 170.34, 130. MCS 2025의 2020년은 96.84.
    usgsRow: "Price, average, cents per pound of silicon: Silicon metal",
    annual: {
      2021: 2.2031,
      2022: 3.6186,
      2023: 1.7969,
      2024: 1.7034,
      2025: 1.3,
    },
    mcs2025: mcs2025("silicon", 0.9684),
  },
  {
    symbol: "W",
    url: chapter("tungsten"),
    usgsRow:
      "Price, concentrate, average in-warehouse Rotterdam, dollars per dry metric ton unit of tungsten trioxide",
    annual: { 2021: 225, 2022: 275, 2023: 258, 2024: 252, 2025: 380 },
    mcs2025: mcs2025("tungsten", 172),
  },
  {
    symbol: "Pr",
    url: chapter("rare-earths"),
    usgsRow:
      "Price, average, dollars per kilogram: Praseodymium oxide, 99.99% minimum",
    annual: { 2021: 93, 2022: 128, 2023: 76, 2024: 56, 2025: 74 },
  },
  {
    symbol: "Nd",
    url: chapter("rare-earths"),
    usgsRow:
      "Price, average, dollars per kilogram: Neodymium oxide, 99.5% minimum",
    annual: { 2021: 98, 2022: 134, 2023: 78, 2024: 56, 2025: 73 },
    mcs2025: mcs2025("rare-earths", 49),
  },
  {
    symbol: "Tb",
    url: chapter("rare-earths-heavy"),
    usgsRow:
      "Price, average, dollars per kilogram: Terbium oxide, 99.99% minimum",
    annual: { 2021: 1_340, 2022: 2_050, 2023: 1_300, 2024: 812, 2025: 1_010 },
    // MCS 2025에는 중희토류 장이 따로 없고 희토류 장에 있다.
    mcs2025: mcs2025("rare-earths", 670),
  },
  {
    symbol: "Dy",
    url: chapter("rare-earths-heavy"),
    usgsRow:
      "Price, average, dollars per kilogram: Dysprosium oxide, 99.5% minimum",
    annual: { 2021: 410, 2022: 382, 2023: 330, 2024: 257, 2025: 239 },
    mcs2025: mcs2025("rare-earths", 261),
  },
]
