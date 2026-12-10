import writeExcelFile from "write-excel-file/node"
import { describe, expect, it } from "vitest"

import { parsePinkSheet, PinkSheetError } from "./pink-sheet"
import {
  type Cell,
  monthlyPrices as fixtureMonthlyPrices,
  pinkSheetWorkbook,
} from "./pink-sheet.fixture"

const HEADERS = ["Phosphate rock", "Potassium chloride **", "Copper", "Urea "]

function monthlyPrices(options: { updated?: string; rows: Cell[][] }) {
  return fixtureMonthlyPrices({ headers: HEADERS, ...options })
}

const workbook = pinkSheetWorkbook

const ROWS: Cell[][] = [
  ["1960M01", "...", 28.5, 715, 42],
  ["1960M02", "…", 28.5, 728, null],
  ["2026M11", 130, 354.3, 13109, 400],
]

describe("parsePinkSheet", () => {
  it("요청한 열의 월 가격과 시트의 갱신일을 돌려준다", async () => {
    const file = await workbook(monthlyPrices({ rows: ROWS }))

    const sheet = await parsePinkSheet(file, ["Copper", "Phosphate rock"])

    expect(sheet.updatedOn).toBe("2026-12-02")
    expect(sheet.series.get("Copper")).toEqual([
      { month: "1960-01-01", value: 715 },
      { month: "1960-02-01", value: 728 },
      { month: "2026-11-01", value: 13109 },
    ])
    expect(sheet.series.get("Phosphate rock")).toEqual([
      { month: "1960-01-01", value: null },
      { month: "1960-02-01", value: null },
      { month: "2026-11-01", value: 130 },
    ])
    expect([...sheet.series.keys()]).toEqual(["Copper", "Phosphate rock"])
  })

  it("열 이름은 앞뒤 공백과 무관하게 맞춘다", async () => {
    const file = await workbook(monthlyPrices({ rows: ROWS }))

    const sheet = await parsePinkSheet(file, ["Urea", "Potassium chloride **"])

    expect(sheet.series.get("Urea")?.map((p) => p.value)).toEqual([
      42,
      null,
      400,
    ])
    expect(sheet.series.get("Potassium chloride **")?.[2]).toEqual({
      month: "2026-11-01",
      value: 354.3,
    })
  })

  it("요청한 열이 없으면 이유를 담아 실패한다", async () => {
    const file = await workbook(monthlyPrices({ rows: ROWS }))

    await expect(parsePinkSheet(file, ["Copper", "Gold"])).rejects.toThrow(
      /Gold/
    )
    await expect(parsePinkSheet(file, ["Gold"])).rejects.toBeInstanceOf(
      PinkSheetError
    )
  })

  it("갱신일 줄의 형식이 다르면 실패한다", async () => {
    const file = await workbook(
      monthlyPrices({ updated: "Last update: 2026-12-02", rows: ROWS })
    )

    await expect(parsePinkSheet(file, ["Copper"])).rejects.toThrow(/Updated on/)
  })

  it("연월 칸의 형식이 다르면 실패한다", async () => {
    const file = await workbook(
      monthlyPrices({ rows: [...ROWS, ["2026-12", 1, 1, 1, 1]] })
    )

    await expect(parsePinkSheet(file, ["Copper"])).rejects.toThrow(/2026-12/)
  })

  it("Monthly Prices 시트가 없으면 실패한다", async () => {
    const file = await writeExcelFile([
      { sheet: "Monthly Indices", data: [["x"]] },
    ]).toBuffer()

    await expect(parsePinkSheet(file, ["Copper"])).rejects.toBeInstanceOf(
      PinkSheetError
    )
  })
})
