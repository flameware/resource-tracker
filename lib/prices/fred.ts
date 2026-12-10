/**
 * FRED(St. Louis Fed) 월별 시리즈. 우라늄은 `PURANUSDM`(IMF 원자료, U.S. Dollars per Pound)이다.
 * API 키는 주소의 쿼리 문자열에 실리므로, 에러 메시지에는 주소를 넣지 않는다.
 */
import type { MonthlyValue } from "./observations"

const API = "https://api.stlouisfed.org/fred/"

export class FredError extends Error {
  override name = "FredError"
}

export type FredSeries = {
  /** 시리즈 `last_updated`를 UTC 날짜(`YYYY-MM-DD`)로. */
  updatedOn: string
  /** 오래된 달부터의 월 가격. 시리즈 시작 전의 빈 값은 빼고, 중간의 빈 값(".")은 null. */
  values: MonthlyValue[]
}

async function get(
  fetchImpl: typeof fetch,
  path: string,
  seriesId: string,
  apiKey: string
): Promise<unknown> {
  const url = new URL(path, API)
  url.searchParams.set("series_id", seriesId)
  url.searchParams.set("api_key", apiKey)
  url.searchParams.set("file_type", "json")
  const response = await fetchImpl(url)
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const reason =
      (body as { error_message?: unknown } | null)?.error_message ??
      "no error message"
    throw new FredError(
      `FRED ${path} ${seriesId} returned ${response.status}: ${String(reason)}`
    )
  }
  return body
}

/** `2026-12-01 10:58:36-06`(오프셋이 시 단위) → UTC 날짜. */
function parseLastUpdated(raw: unknown): string {
  const match =
    typeof raw === "string"
      ? /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})([+-]\d{2})$/.exec(raw)
      : null
  const at = match ? new Date(`${match[1]}T${match[2]}${match[3]}:00`) : null
  if (!at || Number.isNaN(at.getTime())) {
    throw new FredError(`unexpected last_updated: ${JSON.stringify(raw)}`)
  }
  return at.toISOString().slice(0, 10)
}

function parseObservations(raw: unknown): MonthlyValue[] {
  if (!Array.isArray(raw)) {
    throw new FredError("observations missing from FRED response")
  }
  const values: MonthlyValue[] = []
  for (const o of raw as { date?: unknown; value?: unknown }[]) {
    if (typeof o.date !== "string" || !/^\d{4}-\d{2}-01$/.test(o.date)) {
      throw new FredError(`observation date is not YYYY-MM-01: ${o.date}`)
    }
    const value = o.value === "." ? null : Number(o.value)
    if (value !== null && !(Number.isFinite(value) && value > 0)) {
      throw new FredError(`observation ${o.date} value: ${String(o.value)}`)
    }
    if (value === null && values.length === 0) continue
    values.push({ month: o.date, value })
  }
  return values
}

/** 시리즈의 마지막 갱신일만 읽는다. 수집기는 이 값이 그대로면 관측값을 받지 않는다. */
export async function fetchFredUpdatedOn(
  seriesId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const meta = (await get(fetchImpl, "series", seriesId, apiKey)) as {
    seriess?: { last_updated?: unknown }[]
  }
  return parseLastUpdated(meta.seriess?.[0]?.last_updated)
}

export async function downloadFredSeries(
  seriesId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<FredSeries> {
  const updatedOn = await fetchFredUpdatedOn(seriesId, apiKey, fetchImpl)
  const data = (await get(
    fetchImpl,
    "series/observations",
    seriesId,
    apiKey
  )) as { observations?: unknown }
  return { updatedOn, values: parseObservations(data.observations) }
}
