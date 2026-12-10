/** 테스트 전용: 실제 Pink Sheet와 같은 배치의 작은 xlsx를 만든다. `write-excel-file`은 devDependency다. */
import writeExcelFile from "write-excel-file/node"

export type Cell = string | number | null

export function monthlyPrices({
  updated = "Updated on December 02, 2026",
  headers,
  rows,
}: {
  updated?: string
  headers: string[]
  rows: Cell[][]
}): Cell[][] {
  return [
    ["World Bank Commodity Price Data (The Pink Sheet)"],
    ["monthly prices in nominal US dollars, 1960 to present"],
    ["(monthly series are available only in nominal US dollars)"],
    [updated],
    [null, ...headers],
    [null, ...headers.map(() => "($/mt)")],
    ...rows,
  ]
}

/** 진짜 파일처럼 `Monthly Prices` 앞에 다른 시트를 둔다. */
export async function pinkSheetWorkbook(monthly: Cell[][]): Promise<Buffer> {
  return writeExcelFile([
    {
      sheet: "Mismatch Details",
      data: [
        ["Series", "Note"],
        ["x", "y"],
      ],
    },
    { sheet: "Monthly Prices", data: monthly },
  ]).toBuffer()
}
