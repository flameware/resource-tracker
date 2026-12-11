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
