// USGS MCS 2026 각 장 가격 행의 2021–2025 연평균(2025는 추정치), 2020은 MCS 2025 같은 행.
// 두 판이 다르면 MCS 2026을 따른다.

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
  url: string
  usgsRow: string
  annual: Record<number, number>
  // 갈륨·프라세오디뮴은 없다. MCS 2020–2025의 갈륨 수입 단가는 고순도·저순도 두 행으로만 나뉘어 이 행과
  // 기준이 다르고, 희토류 가격 표에는 프라세오디뮴 산화물 행이 없다.
  mcs2025?: { url: string; annual: Record<number, number> }
}

export const ESTIMATED_YEAR = 2025

const chapter = (name: string) =>
  `https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-${name}.pdf`

const mcs2025 = (name: string, value2020: number) => ({
  url: `https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-${name}.pdf`,
  annual: { 2020: value2020 },
})

export const B_GRADE_PRICES: readonly AnnualPriceSeed[] = [
  {
    symbol: "Ga",
    url: chapter("gallium"),
    usgsRow: "Price, average unit value of imports, dollars per kilogram",
    annual: { 2021: 277, 2022: 432, 2023: 365, 2024: 439, 2025: 580 },
  },
  {
    symbol: "Mg",
    url: chapter("magnesium-metal"),
    usgsRow: "Price, annual average: U.S. spot Western, dollars per pound",
    annual: { 2021: 3.53, 2022: 7.59, 2023: 4.98, 2024: 3.52, 2025: 3.2 },
    mcs2025: mcs2025("magnesium-metal", 2.48),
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
