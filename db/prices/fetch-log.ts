/**
 * 수집 실행 한 번을 `fetch_logs`에 남긴다. 출처와 무관하다.
 * 로그는 적재 트랜잭션 밖에서 쓴다 — 적재가 실패해도 failed 기록은 남아야 한다.
 */
import { getDb, type Db } from "../index"
import * as schema from "../schema"
import type { PriceCounts } from "./apply-prices"

export type FetchRun = {
  /** 출처가 밝힌 갱신일(`YYYY-MM-DD`). 모르면 null. */
  sourceUpdatedOn: string | null
  result: PriceCounts
  message?: string
}

export type FetchLogEntry<R extends FetchRun = FetchRun> = R & {
  outcome: schema.FetchOutcome
}

// 과거 적재는 이 에러면 그 출처만 건너뛰고 다른 출처를 계속한다.
export class SourceKeyMissingError extends Error {
  override name = "SourceKeyMissingError"
  constructor(envName: string, skipped: string) {
    super(`${envName} is not set; ${skipped} skipped`)
  }
}

export function messageOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  const cause = (error as { cause?: unknown }).cause
  return cause instanceof Error
    ? `${error.message} — ${cause.message}`
    : error.message
}

export async function withFetchLog<R extends FetchRun>(
  source: schema.PriceSource,
  run: () => Promise<R>,
  db: Db = getDb()
): Promise<FetchLogEntry<R>> {
  let entry: FetchLogEntry<R>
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
    inserted: entry.result.inserted,
    revised: entry.result.revised,
    held: entry.result.held,
    message: entry.message ?? null,
  })
  return entry
}
