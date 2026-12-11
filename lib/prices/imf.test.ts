import writeExcelFile from "write-excel-file/node"
import { describe, expect, it } from "vitest"

import { ImfError, parseImf } from "./imf"
import { externalSheet, IMF_COLUMNS, imfWorkbook } from "./imf.fixture"

const { cobalt, molybdenum, lithium } = IMF_COLUMNS

describe("parseImf", () => {
  it("1행 코드로 열을 찾아 시리즈가 시작한 달부터의 월 가격을 돌려준다", async () => {
    const file = await imfWorkbook(
      externalSheet(
        [cobalt, molybdenum],
        [
          ["1980M12", null, null],
          ["1981M1", 18159.9998474121, null],
          ["2010M5", 41_000, 36637.5],
          ["2026M8", 55853.75, 71466.5],
        ]
      )
    )

    const sheet = await parseImf(file, ["PLMMODY", "PCOBA"])

    expect(sheet.get("PCOBA")).toEqual([
      { month: "1981-01-01", value: 18159.9998474121 },
      { month: "2010-05-01", value: 41_000 },
      { month: "2026-08-01", value: 55853.75 },
    ])
    expect(sheet.get("PLMMODY")).toEqual([
      { month: "2010-05-01", value: 36637.5 },
      { month: "2026-08-01", value: 71466.5 },
    ])
  })
  it("코드가 없는 열은 2행 설명으로 찾고, 시작한 뒤의 빈 달은 null로 둔다", async () => {
    const file = await imfWorkbook(
      externalSheet(
        [cobalt, lithium],
        [
          ["2012M5", 30_000, null],
          ["2012M6", 30_500, 64_000],
          ["2012M7", 31_000, null],
          ["2012M8", 31_500, 65_000],
        ]
      )
    )

    const sheet = await parseImf(file, [` ${lithium.description} `])

    expect(sheet.get(` ${lithium.description} `)).toEqual([
      { month: "2012-06-01", value: 64_000 },
      { month: "2012-07-01", value: null },
      { month: "2012-08-01", value: 65_000 },
    ])
  })

  it("요청한 시리즈가 코드에도 설명에도 없으면 이유를 담아 실패한다", async () => {
    const file = await imfWorkbook(
      externalSheet([cobalt], [["2026M8", 55_000]])
    )

    await expect(parseImf(file, ["PCOBA", "PGOLD"])).rejects.toThrow(/PGOLD/)
    await expect(parseImf(file, ["PGOLD"])).rejects.toBeInstanceOf(ImfError)
  })

  it("같은 코드가 두 열에 있으면 어느 열인지 알 수 없어 실패한다", async () => {
    const file = await imfWorkbook(
      externalSheet([cobalt, cobalt], [["2026M8", 55_000, 55_000]])
    )

    await expect(parseImf(file, ["PCOBA"])).rejects.toThrow(/2 columns/)
  })

  it("연월 칸의 형식이 다르면 실패한다", async () => {
    const file = await imfWorkbook(
      externalSheet([cobalt], [["2026-08", 55_000]])
    )

    await expect(parseImf(file, ["PCOBA"])).rejects.toThrow(/2026-08/)
  })

  it("External 시트가 없으면 실패한다", async () => {
    const file = await writeExcelFile([
      { sheet: "Sheet1", data: [["x"]] },
    ]).toBuffer()

    await expect(parseImf(file, ["PCOBA"])).rejects.toBeInstanceOf(ImfError)
  })
})
