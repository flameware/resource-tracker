/**
 * IMF 국제 원자재 가격(Primary Commodity Prices) 월별 xlsx. 내려받기와 파싱을 나눠 둔다.
 * 파일 안에 갱신일이 없어 수집기는 응답의 Last-Modified로 변경 여부를 판단한다.
 */
import { readSheet, SheetNotFoundError } from "read-excel-file/node"

import type { MonthlyValue } from "./observations"

const SHEET = "External"
const CODE_ROW = 0
const DESCRIPTION_ROW = 1
const FIRST_DATA_ROW = 4

export const IMF_FILE_URL =
  "https://www.imf.org/-/media/files/research/commodityprices/monthly/external-data.xlsx"

// IMF의 Akamai는 Node fetch의 기본 User-Agent("node")를 403으로 막고 curl·wget 같은 일반 도구는 받는다(2026-12-11 확인).
const USER_AGENT = "curl/8.7.1"

export class ImfError extends Error {
  override name = "ImfError"
}

export type ImfFile = {
  url: string
  /** 응답의 Last-Modified. 헤더가 없거나 읽을 수 없으면 null. */
  lastModified: Date | null
  /** Last-Modified의 UTC 날짜(`YYYY-MM-DD`). 파일 안에 갱신일이 없어 이것을 출처 갱신일로 쓴다. */
  updatedOn: string | null
  data: Uint8Array
}

/** `since`를 주면 조건부 GET을 보내고, 파일이 그 뒤로 바뀌지 않았으면(304) 내려받지 않고 null이다. */
export function downloadImf(fetchImpl?: typeof fetch): Promise<ImfFile>
export function downloadImf(
  fetchImpl: typeof fetch,
  since: Date | null
): Promise<ImfFile | null>
export async function downloadImf(
  fetchImpl: typeof fetch = fetch,
  since: Date | null = null
): Promise<ImfFile | null> {
  const headers: Record<string, string> = { "user-agent": USER_AGENT }
  if (since) headers["if-modified-since"] = since.toUTCString()
  const response = await fetchImpl(IMF_FILE_URL, {
    redirect: "follow",
    headers,
  })
  if (response.status === 304) return null
  if (!response.ok) {
    throw new ImfError(`GET ${IMF_FILE_URL} returned ${response.status}`)
  }
  const header = response.headers.get("last-modified")
  const parsed = header ? new Date(header) : null
  const lastModified = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null
  return {
    url: IMF_FILE_URL,
    lastModified,
    updatedOn: lastModified?.toISOString().slice(0, 10) ?? null,
    data: new Uint8Array(await response.arrayBuffer()),
  }
}

function parseMonth(cell: unknown, excelRow: number): string {
  const match =
    typeof cell === "string" ? /^(\d{4})M(\d{1,2})$/.exec(cell.trim()) : null
  const month = match ? Number(match[2]) : 0
  if (!match || month < 1 || month > 12) {
    throw new ImfError(
      `row ${excelRow}: month is not YYYYMm: ${JSON.stringify(cell)}`
    )
  }
  return `${match[1]}-${String(month).padStart(2, "0")}-01`
}

function labels(row: unknown[] | undefined): (string | null)[] {
  return (row ?? []).map((c) => (typeof c === "string" ? c.trim() : null))
}

/**
 * 시리즈 이름마다 1행(IMF 코드)에서 먼저 찾고, 없으면 2행(설명)에서 찾는다. 코드가 없는 열은 설명으로 부른다.
 * 둘 중 어디서든 여러 열이 맞으면 어느 열인지 알 수 없어 실패한다.
 */
function findColumn(rows: unknown[][], name: string): number {
  for (const r of [CODE_ROW, DESCRIPTION_ROW]) {
    const row = labels(rows[r])
    const hits = row.flatMap((label, i) =>
      i > 0 && label === name.trim() ? [i] : []
    )
    if (hits.length > 1) {
      throw new ImfError(`series "${name}" matches ${hits.length} columns`)
    }
    if (hits.length === 1) return hits[0]!
  }
  throw new ImfError(`series "${name}" not found in "${SHEET}"`)
}

/** 요청한 시리즈 이름 → 오래된 달부터의 월 가격. 시리즈 시작 전의 빈 달은 빼고, 중간의 빈 칸은 null. */
export async function parseImf(
  file: Buffer | ArrayBuffer | Uint8Array,
  seriesNames: readonly string[]
): Promise<Map<string, MonthlyValue[]>> {
  let rows: unknown[][]
  try {
    rows = await readSheet(file, SHEET)
  } catch (error) {
    if (error instanceof SheetNotFoundError) {
      throw new ImfError(`sheet "${SHEET}" not found`)
    }
    throw error
  }

  const columns = seriesNames.map((name) => ({
    name,
    index: findColumn(rows, name),
  }))
  const series = new Map<string, MonthlyValue[]>(
    columns.map((c) => [c.name, []])
  )
  for (let r = FIRST_DATA_ROW; r < rows.length; r++) {
    const row = rows[r]!
    if (row.every((cell) => cell === null || cell === "")) continue
    const month = parseMonth(row[0], r + 1)
    for (const { name, index } of columns) {
      const cell = row[index]
      const value = typeof cell === "number" && cell > 0 ? cell : null
      const values = series.get(name)!
      if (value === null && values.length === 0) continue
      values.push({ month, value })
    }
  }
  return series
}
