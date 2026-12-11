/**
 * 일일 가격 수집기. Vercel Cron이 부르는 라우트(`app/api/cron/collect`)의 본체다.
 *
 * - Pink Sheet, FRED, IMF, 관세청을 차례로 확인한다. 출처 갱신일이 마지막으로 반영한 갱신일과 같으면
 *   내려받거나 적용하지 않고 `unchanged`로 남긴다.
 *   - Pink Sheet: 조건부 GET(If-Modified-Since)이 304면 내려받지 않는다. 받았어도 시트 A4의
 *     갱신일이 같으면 적용하지 않는다.
 *   - FRED: 시리즈 `last_updated`가 같으면 관측값을 받지 않는다.
 *   - IMF: 파일 안에 갱신일이 없어 Last-Modified 날짜를 갱신일로 쓴다. 조건부 GET이 304면 내려받지 않는다.
 *   - 관세청: 갱신일이 없고 최근 달이 정정되므로 매번 전월까지 최근 12개월을 다시 받는다. 키가 없으면 건너뛴다.
 * - 새 달에는 50% 급변 보류 규칙을 켠다(과거 적재는 끈다, #15).
 * - 한 출처의 실패는 `failed`로 남기고 다음 출처로 넘어간다.
 * - 값이 바뀌면 홈과 그 자원의 상세 페이지(비원소면 비원소 탭도)만 다시 생성한다. `revalidatePath`는 Next 요청 밖에서
 *   던지므로 호출자가 넘긴다.
 * - 함수 제한 60초(ADR 0001) 안에 끝나도록 출처마다 네트워크 시간에 상한을 둔다.
 */
import { and, desc, eq, inArray, isNotNull, ne } from "drizzle-orm"

import { addMonths, previousMonthKst } from "@/lib/prices/customs-kr"
import { downloadImf } from "@/lib/prices/imf"
import { downloadPinkSheet } from "@/lib/prices/pink-sheet"

import { pricePaths } from "../admin/mutation-result"
import { getDb, type Db } from "../index"
import * as schema from "../schema"
import {
  NO_COUNTS,
  noChanges,
  type ApplyResult,
  type PriceCounts,
} from "./apply-prices"
import { importCustomsKr } from "./customs-kr"
import { messageOf, withFetchLog, type FetchRun } from "./fetch-log"
import { importFred } from "./fred"
import { importImf } from "./imf"
import { importPinkSheet } from "./pink-sheet"

// 출처 하나(페이지·파일 또는 API 호출 전부)에 쓰는 네트워크 시간 상한. 네 출처 합이 60초 안이다.
const SOURCE_TIMEOUT_MS = 12_000
// 관세청은 매번 전월까지 이만큼을 다시 받는다(한 요청의 최대 기간).
const CUSTOMS_KR_RECENT_MONTHS = 12

export type CollectOptions = {
  fredApiKey: string | undefined
  customsKrApiKey: string | undefined
  revalidate: (paths: string[]) => void
  fetch?: typeof fetch
  /** 관세청 조회 기간의 기준 시각. 기본은 지금이다. */
  now?: Date
}

export type SourceReport = PriceCounts & {
  source: schema.PriceSource
  outcome: schema.FetchOutcome
  sourceUpdatedOn: string | null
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
    ["imf", (f) => collectImf(f, db)],
    [
      "customs_kr",
      (f) =>
        importCustomsKr(
          {
            apiKey: options.customsKrApiKey,
            months: recentMonths(options.now ?? new Date()),
            holdLargeMoves: true,
            fetch: f,
          },
          db
        ),
    ],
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
        ...NO_COUNTS,
        message: messageOf(error),
      })
    }
  }

  const revalidated = changed.size
    ? pricePaths(await resourcesOf([...changed], db))
    : []
  if (revalidated.length) options.revalidate(revalidated)
  return { sources, revalidated }
}

async function collectPinkSheet(
  fetchImpl: typeof fetch,
  db: Db
): Promise<SourceRun> {
  const last = await lastAppliedOn("pink_sheet", db)
  const file = await downloadPinkSheet(fetchImpl, last ? endOfDay(last) : null)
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
  return importFred(
    {
      apiKey,
      holdLargeMoves: true,
      unlessUpdatedOn: await lastAppliedOn("fred", db),
      fetch: fetchImpl,
    },
    db
  )
}

async function collectImf(fetchImpl: typeof fetch, db: Db): Promise<SourceRun> {
  const last = await lastAppliedOn("imf", db)
  const file = await downloadImf(fetchImpl, last ? endOfDay(last) : null)
  if (!file) {
    return unchanged(last, `file not modified since ${last} (304)`)
  }
  const run = await importImf(
    file.data,
    { updatedOn: file.updatedOn, holdLargeMoves: true, unlessUpdatedOn: last },
    db
  )
  return { ...run, message: run.message ?? file.url }
}

/** 한국 시간 기준 전월까지의 최근 12개월. */
function recentMonths(now: Date) {
  const to = previousMonthKst(now)
  return { from: addMonths(to, 1 - CUSTOMS_KR_RECENT_MONTHS), to }
}

// 마지막으로 반영(updated)하거나 확인(unchanged)한 출처 갱신일. 실패한 실행은 치지 않는다.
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
    result: noChanges(),
    message,
  }
}

/**
 * 출처 갱신일 그날 UTC 끝. Pink Sheet는 시트 갱신일(워싱턴 기준 날짜)이고 IMF는 Last-Modified의 UTC 날짜다. 같은 날 올린 파일은 304가 되고, 날짜가 바뀌어
 * 늦게 올라온 파일은 받은 뒤 시트 갱신일로 다시 거른다.
 */
function endOfDay(date: string): Date {
  return new Date(`${date}T23:59:59Z`)
}

// 출처 하나의 모든 요청이 같은 마감을 공유한다.
function withDeadline(fetchImpl: typeof fetch, ms: number): typeof fetch {
  const signal = AbortSignal.timeout(ms)
  return ((input: Parameters<typeof fetch>[0], init?: RequestInit) =>
    fetchImpl(input, { ...init, signal })) as typeof fetch
}

async function resourcesOf(ids: number[], db: Db) {
  return db
    .select({ slug: schema.resources.slug, kind: schema.resources.kind })
    .from(schema.resources)
    .where(inArray(schema.resources.id, ids))
}
