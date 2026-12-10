/**
 * World Bank Pink Sheet(월별 과거 데이터 xlsx). 파일 찾기·내려받기와 파싱을 나눠 둔다 —
 * 수집기는 내려받은 응답의 Last-Modified와 시트 안의 갱신일로 변경 여부를 판단한다.
 */
import { readSheet, SheetNotFoundError } from "read-excel-file/node"

import type { MonthlyValue } from "./observations"

export const PINK_SHEET_PAGE_URL =
  "https://www.worldbank.org/en/research/commodity-markets"

const SHEET = "Monthly Prices"
const UPDATED_ROW = 3
const HEADER_ROW = 4
const FIRST_DATA_ROW = 6

export class PinkSheetError extends Error {
  override name = "PinkSheetError"
}

export type PinkSheet = {
  /** 시트 A4의 "Updated on <Month> DD, YYYY"를 `YYYY-MM-DD`로. */
  updatedOn: string
  /** 요청한 열 이름 → 오래된 달부터의 월 가격. 숫자가 아닌 칸은 null. */
  series: Map<string, MonthlyValue[]>
}

const MONTHLY_LINK =
  /href="(https:\/\/thedocs\.worldbank\.org\/[^"]*\/CMO-Historical-Data-Monthly\.xlsx)"/gi

/** 파일 주소는 해마다 바뀌므로 Commodity Markets 페이지에서 찾는다. 정확히 하나여야 한다. */
export function findMonthlyFileUrl(html: string): string {
  const urls = [...new Set([...html.matchAll(MONTHLY_LINK)].map((m) => m[1]!))]
  if (urls.length !== 1) {
    throw new PinkSheetError(
      `expected one CMO-Historical-Data-Monthly.xlsx link on ${PINK_SHEET_PAGE_URL}, found ${urls.length}`
    )
  }
  return urls[0]!
}

export type PinkSheetFile = {
  url: string
  /** 파일 응답의 Last-Modified. 헤더가 없거나 읽을 수 없으면 null. */
  lastModified: Date | null
  data: Uint8Array
}

async function get(
  fetchImpl: typeof fetch,
  url: string,
  headers?: HeadersInit
): Promise<Response> {
  const response = await fetchImpl(url, { redirect: "follow", headers })
  if (response.status === 304) return response
  if (!response.ok) {
    throw new PinkSheetError(`GET ${url} returned ${response.status}`)
  }
  return response
}

export async function downloadPinkSheet(
  fetchImpl: typeof fetch = fetch
): Promise<PinkSheetFile> {
  return (await download(fetchImpl))!
}

/**
 * 파일이 `since` 뒤로 바뀌지 않았으면(조건부 GET → 304) 내려받지 않고 null이다.
 * 주소는 해마다 바뀌므로 페이지는 매번 읽는다. 주소가 바뀐 새 파일은 Last-Modified도 새로우므로 200이다.
 */
export async function downloadPinkSheetIfModified(
  since: Date,
  fetchImpl: typeof fetch = fetch
): Promise<PinkSheetFile | null> {
  return download(fetchImpl, since)
}

async function download(
  fetchImpl: typeof fetch,
  since?: Date
): Promise<PinkSheetFile | null> {
  const page = await get(fetchImpl, PINK_SHEET_PAGE_URL)
  const url = findMonthlyFileUrl(await page.text())
  const file = await get(
    fetchImpl,
    url,
    since ? { "if-modified-since": since.toUTCString() } : undefined
  )
  if (file.status === 304) return null
  const header = file.headers.get("last-modified")
  const lastModified = header ? new Date(header) : null
  return {
    url,
    lastModified:
      lastModified && !Number.isNaN(lastModified.getTime())
        ? lastModified
        : null,
    data: new Uint8Array(await file.arrayBuffer()),
  }
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

function parseUpdatedOn(cell: unknown): string {
  const match =
    typeof cell === "string"
      ? /^Updated on ([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(cell.trim())
      : null
  const month = match ? MONTHS.indexOf(match[1]!) + 1 : 0
  if (!match || month === 0) {
    throw new PinkSheetError(
      `A4 is not "Updated on <Month> DD, YYYY": ${JSON.stringify(cell)}`
    )
  }
  return `${match[3]}-${pad(month)}-${pad(Number(match[2]))}`
}

function parseMonth(cell: unknown, excelRow: number): string {
  const match = typeof cell === "string" ? /^(\d{4})M(\d{2})$/.exec(cell) : null
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) {
    throw new PinkSheetError(
      `row ${excelRow}: month is not YYYYMmm: ${JSON.stringify(cell)}`
    )
  }
  return `${match[1]}-${match[2]}-01`
}

function pad(n: number): string {
  return String(n).padStart(2, "0")
}

/** xlsx를 열 이름별 월 가격으로 바꾼다. 시트·열·형식이 예상과 다르면 PinkSheetError. */
export async function parsePinkSheet(
  file: Buffer | ArrayBuffer | Uint8Array,
  seriesNames: readonly string[]
): Promise<PinkSheet> {
  let rows: unknown[][]
  try {
    rows = await readSheet(file, SHEET)
  } catch (error) {
    if (error instanceof SheetNotFoundError) {
      throw new PinkSheetError(`sheet "${SHEET}" not found`)
    }
    throw error
  }

  const updatedOn = parseUpdatedOn(rows[UPDATED_ROW]?.[0])
  const headers = (rows[HEADER_ROW] ?? []).map((h) =>
    typeof h === "string" ? h.trim() : null
  )
  const columns = seriesNames.map((name) => {
    const index = headers.indexOf(name.trim())
    if (index < 0) {
      throw new PinkSheetError(`column "${name}" not found in "${SHEET}"`)
    }
    return { name, index }
  })

  const series = new Map<string, MonthlyValue[]>(
    columns.map((c) => [c.name, []])
  )
  for (let r = FIRST_DATA_ROW; r < rows.length; r++) {
    const row = rows[r]!
    if (row.every((cell) => cell === null || cell === "")) continue
    const month = parseMonth(row[0], r + 1)
    for (const { name, index } of columns) {
      const cell = row[index]
      series.get(name)!.push({
        month,
        value: typeof cell === "number" && cell > 0 ? cell : null,
      })
    }
  }
  return { updatedOn, series }
}
