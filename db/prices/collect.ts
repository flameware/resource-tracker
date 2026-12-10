/**
 * 일일 가격 수집기. Vercel Cron이 부르는 라우트(`app/api/cron/collect`)의 본체다.
 *
 * - Pink Sheet와 FRED를 차례로 확인한다. 출처 갱신일이 마지막으로 반영한 갱신일과 같으면
 *   내려받거나 적용하지 않고 `unchanged`로 남긴다.
 *   - Pink Sheet: 조건부 GET(If-Modified-Since)이 304면 내려받지 않는다. 받았어도 시트 A4의
 *     갱신일이 같으면 적용하지 않는다.
 *   - FRED: 시리즈 `last_updated`가 같으면 관측값을 받지 않는다.
 * - 새 달에는 50% 급변 보류 규칙을 켠다(과거 적재는 끈다, #15).
 * - 한 출처의 실패는 `failed`로 남기고 다음 출처로 넘어간다.
 * - 값이 바뀌면 홈과 그 자원의 상세 페이지만 다시 생성한다. `revalidatePath`는 Next 요청 밖에서
 *   던지므로 호출자가 넘긴다.
 * - 함수 제한 60초(ADR 0001) 안에 끝나도록 출처마다 네트워크 시간에 상한을 둔다.
 */
import { and, desc, eq, inArray, isNotNull, ne } from "drizzle-orm"

import { fetchFredUpdatedOn } from "@/lib/prices/fred"
import {
  downloadPinkSheet,
  downloadPinkSheetIfModified,
} from "@/lib/prices/pink-sheet"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import type { ApplyResult } from "./apply-prices"
import { messageOf, withFetchLog, type FetchRun } from "./fetch-log"
import { FredKeyMissingError, importFred } from "./fred"
import { importPinkSheet } from "./pink-sheet"

/** 출처 하나(페이지·파일 또는 API 호출 전부)에 쓰는 네트워크 시간 상한. 두 출처 합이 60초 안이다. */
const SOURCE_TIMEOUT_MS = 20_000

export type CollectOptions = {
  fredApiKey: string | undefined
  /** 다시 생성할 경로들. 라우트에서는 `revalidatePath`를 부른다. */
  revalidate: (paths: string[]) => void
  fetch?: typeof fetch
}

export type SourceReport = {
  source: schema.PriceSource
  outcome: schema.FetchOutcome
  sourceUpdatedOn: string | null
  inserted: number
  revised: number
  held: number
  message?: string
}

export type CollectReport = {
  sources: SourceReport[]
  revalidated: string[]
}

type SourceRun = FetchRun & { result: ApplyResult }

export async function collectPrices(
  options: CollectOptions,
  db: Db = getDb()
): Promise<CollectReport> {
  const collectors: [
    schema.PriceSource,
    (fetchImpl: typeof fetch) => Promise<SourceRun>,
  ][] = [
    ["pink_sheet", (f) => collectPinkSheet(f, db)],
    ["fred", (f) => collectFred(f, options.fredApiKey, db)],
  ]

  const sources: SourceReport[] = []
  const changed = new Set<number>()
  for (const [source, collect] of collectors) {
    const fetchImpl = withDeadline(options.fetch ?? fetch, SOURCE_TIMEOUT_MS)
    try {
      const entry = await withFetchLog(source, () => collect(fetchImpl), db)
      for (const id of entry.result.changedResourceIds) changed.add(id)
      const { inserted, revised, held } = entry.result
      sources.push({
        source,
        outcome: entry.outcome,
        sourceUpdatedOn: entry.sourceUpdatedOn,
        inserted,
        revised,
        held,
        ...(entry.message ? { message: entry.message } : {}),
      })
    } catch (error) {
      sources.push({
        source,
        outcome: "failed",
        sourceUpdatedOn: null,
        inserted: 0,
        revised: 0,
        held: 0,
        message: messageOf(error),
      })
    }
  }

  const revalidated = changed.size
    ? ["/", ...(await slugsOf([...changed], db)).map((s) => `/resources/${s}`)]
    : []
  if (revalidated.length) options.revalidate(revalidated)
  return { sources, revalidated }
}

async function collectPinkSheet(
  fetchImpl: typeof fetch,
  db: Db
): Promise<SourceRun> {
  const last = await lastAppliedOn("pink_sheet", db)
  const file = last
    ? await downloadPinkSheetIfModified(endOfDay(last), fetchImpl)
    : await downloadPinkSheet(fetchImpl)
  if (!file) {
    return unchanged(last, `file not modified since ${last} (304)`)
  }
  const run = await importPinkSheet(
    file.data,
    { holdLargeMoves: true, unlessUpdatedOn: last },
    db
  )
  const modified = file.lastModified?.toISOString() ?? "unknown"
  return {
    ...run,
    message: run.message ?? `${file.url} (Last-Modified ${modified})`,
  }
}

async function collectFred(
  fetchImpl: typeof fetch,
  apiKey: string | undefined,
  db: Db
): Promise<SourceRun> {
  if (!apiKey) throw new FredKeyMissingError()
  const linked = await db
    .select({ series: schema.resources.priceSeries })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "fred"))
  let updatedOn: string | null = null
  for (const { series } of linked) {
    const on = await fetchFredUpdatedOn(series!, apiKey, fetchImpl)
    if (!updatedOn || on > updatedOn) updatedOn = on
  }

  const last = await lastAppliedOn("fred", db)
  if (updatedOn && updatedOn === last) {
    return unchanged(last, `series last updated ${last} is already applied`)
  }
  return importFred({ apiKey, holdLargeMoves: true, fetch: fetchImpl }, db)
}

/** 마지막으로 반영(updated)하거나 확인(unchanged)한 출처 갱신일. 실패한 실행은 치지 않는다. */
async function lastAppliedOn(
  source: schema.PriceSource,
  db: Db
): Promise<string | null> {
  const [row] = await db
    .select({ on: schema.fetchLogs.sourceUpdatedOn })
    .from(schema.fetchLogs)
    .where(
      and(
        eq(schema.fetchLogs.source, source),
        ne(schema.fetchLogs.outcome, "failed"),
        isNotNull(schema.fetchLogs.sourceUpdatedOn)
      )
    )
    .orderBy(desc(schema.fetchLogs.id))
    .limit(1)
  return row?.on ?? null
}

function unchanged(sourceUpdatedOn: string | null, message: string): SourceRun {
  return {
    sourceUpdatedOn,
    result: { inserted: 0, revised: 0, held: 0, changedResourceIds: [] },
    message,
  }
}

/**
 * 시트 갱신일(워싱턴 기준 날짜) 그날 UTC 끝. 같은 날 올린 파일은 304가 되고, 날짜가 바뀌어
 * 늦게 올라온 파일은 받은 뒤 시트 갱신일로 다시 거른다.
 */
function endOfDay(date: string): Date {
  return new Date(`${date}T23:59:59Z`)
}

/** 출처 하나의 모든 요청이 같은 마감을 공유한다. */
function withDeadline(fetchImpl: typeof fetch, ms: number): typeof fetch {
  const signal = AbortSignal.timeout(ms)
  return ((input: Parameters<typeof fetch>[0], init?: RequestInit) =>
    fetchImpl(input, { ...init, signal })) as typeof fetch
}

async function slugsOf(ids: number[], db: Db): Promise<string[]> {
  const rows = await db
    .select({ slug: schema.resources.slug })
    .from(schema.resources)
    .where(inArray(schema.resources.id, ids))
    .orderBy(schema.resources.slug)
  return rows.map((r) => r.slug)
}
