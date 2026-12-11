/**
 * 테스트 전용: 실제 IMF `external-data.xlsx`(2026-12-11 받음)와 같은 배치의 작은 xlsx를 만든다.
 * 1행 코드(없으면 빈 칸), 2행 설명, 3행 단위, 4행 주기, 5행부터 `1980M1` 형식의 월별 값이다.
 */
import writeExcelFile from "write-excel-file/node"

export type Cell = string | number | null

export type ImfColumn = { code: string | null; description: string }

export const IMF_COLUMNS = {
  cobalt: {
    code: "PCOBA",
    description: "Cobalt, minimum 99.80% purity, LME spot price, USD/ton",
  },
  palladium: {
    code: "PPALLA",
    description: "Palladium, LME spot price, USD/ troy ounce",
  },
  molybdenum: {
    code: "PLMMODY",
    description:
      "Molybdenum, 57 to 63% purity contained in roasted molybdenum concentrate, LME spot price, USD/ton",
  },
  lithium: { code: null, description: "Lithium Metal =99%, Battery Grade" },
  manganese: {
    code: null,
    description: "Manganese Electro CIF NWE (US$/MT)",
  },
  silicon: { code: null, description: "Silicon Lumps CIF NWE (US$/MT)" },
} as const satisfies Record<string, ImfColumn>

export function externalSheet(
  columns: readonly ImfColumn[],
  rows: Cell[][]
): Cell[][] {
  return [
    ["Commodity", ...columns.map((c) => c.code)],
    ["Commodity.Description", ...columns.map((c) => c.description)],
    ["Data Type", ...columns.map(() => "USD")],
    ["Frequency", ...columns.map(() => "Monthly")],
    ...rows,
  ]
}

export async function imfWorkbook(external: Cell[][]): Promise<Buffer> {
  return writeExcelFile([{ sheet: "External", data: external }]).toBuffer()
}
