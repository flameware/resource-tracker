/**
 * 수집 실행 한 번을 `fetch_logs`에 남긴다. 출처와 무관하다.
 * 로그는 적재 트랜잭션 밖에서 쓴다 — 적재가 실패해도 failed 기록은 남아야 한다.
 */
import { getDb, type Db } from "../index"
import * as schema from "../schema"
import type { ApplyResult } from "./apply-prices"

export type FetchRun = {
  /** 출처가 밝힌 갱신일(`YYYY-MM-DD`). 모르면 null. */
  sourceUpdatedOn: string | null
  result: ApplyResult
  message?: string
}

export type FetchLogEntry = FetchRun & { outcome: schema.FetchOutcome }

function messageOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  const cause = (error as { cause?: unknown }).cause
  return cause instanceof Error
    ? `${error.message} — ${cause.message}`
    : error.message
}

/** `run`이 끝나면 updated/unchanged를, 던지면 failed를 남긴다. 에러는 다시 던진다. */
export async function withFetchLog(
  source: schema.PriceSource,
  run: () => Promise<FetchRun>,
  db: Db = getDb()
): Promise<FetchLogEntry> {
  let entry: FetchLogEntry
  try {
    const done = await run()
    const { inserted, revised } = done.result
    entry = {
      ...done,
      outcome: inserted + revised > 0 ? "updated" : "unchanged",
    }
  } catch (error) {
    await db.insert(schema.fetchLogs).values({
      source,
      outcome: "failed",
      message: messageOf(error),
    })
    throw error
  }
  await db.insert(schema.fetchLogs).values({
    source,
    outcome: entry.outcome,
    sourceUpdatedOn: entry.sourceUpdatedOn,
    ...entry.result,
    message: entry.message ?? null,
  })
  return entry
}
