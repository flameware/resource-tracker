/**
 * Pink Sheet 월별 과거 데이터 전체(1960년~)와 FRED 시리즈 전체(우라늄 1992년~)를 `DATABASE_URL`에
 * 적재한다. 여러 번 돌려도 결과가 같다. `FRED_API_KEY`가 없으면 FRED만 건너뛰고 로그에 이유를 남긴다.
 *
 *   npm run prices:backfill
 *
 * 과거 적재는 50% 규칙을 끈다 — 값이 빈 달만 보류한다(#15). 실행 결과는 `fetch_logs`에 남는다.
 * `.env.local`을 읽되, 이미 설정된 환경변수가 우선한다.
 */
import { existsSync } from "node:fs"

import { sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { pgConnection } from "../db/connection"
import type { Db } from "../db/index"
import { withFetchLog, type FetchRun } from "../db/prices/fetch-log"
import { FredKeyMissingError, importFred } from "../db/prices/fred"
import { importPinkSheet } from "../db/prices/pink-sheet"
import * as schema from "../db/schema"
import { downloadPinkSheet } from "../lib/prices/pink-sheet"

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")

  const pool = new Pool(pgConnection(url, process.env.DATABASE_SSL_CA))
  const db = drizzle(pool, { schema })
  try {
    // 출처마다 따로 돈다 — 한 출처가 실패해도 다른 출처는 적재한다.
    const outcomes = [
      await backfill("Pink Sheet", "pink_sheet", db, async () => {
        const file = await downloadPinkSheet()
        const run = await importPinkSheet(
          file.data,
          { holdLargeMoves: false },
          db
        )
        const modified = file.lastModified?.toISOString() ?? "unknown"
        return {
          ...run,
          message: `backfill ${file.url} (Last-Modified ${modified})`,
        }
      }),
      await backfill("FRED", "fred", db, async () => ({
        ...(await importFred(
          { apiKey: process.env.FRED_API_KEY, holdLargeMoves: false },
          db
        )),
        message: "backfill FRED series/observations",
      })),
    ]

    const summary = await db.execute<{
      symbol: string
      source: string
      rows: number
      held: number
      first: string
      last: string
      recent_confirmed: number
    }>(sql`
      select r.symbol, r.price_source as source, count(*)::int as rows,
             count(*) filter (where p.status = 'held')::int as held,
             min(p.month)::text as first, max(p.month)::text as last,
             count(*) filter (
               where p.status = 'confirmed'
                 and p.month > (select max(month) from prices q where q.resource_id = r.id) - interval '60 months'
             )::int as recent_confirmed
      from resources r join prices p on p.resource_id = r.id
      where r.price_source is not null
      group by r.id, r.symbol order by r.atomic_number
    `)
    for (const r of summary.rows) {
      process.stdout.write(
        `  ${r.symbol.padEnd(2)} [${r.source}] ${r.first}–${r.last} ${r.rows}개월, 보류 ${r.held}, 최근 60개월 중 확정 ${r.recent_confirmed}\n`
      )
    }
    if (outcomes.includes("failed")) process.exitCode = 1
  } finally {
    await pool.end()
  }
}

/** 한 출처를 적재하고 결과를 출력한다. 키가 없어 건너뛴 FRED는 실패로 치지 않는다. */
async function backfill(
  label: string,
  source: schema.PriceSource,
  db: Db,
  run: () => Promise<FetchRun>
): Promise<"ok" | "skipped" | "failed"> {
  try {
    const log = await withFetchLog(source, run, db)
    const { inserted, revised, held } = log.result
    process.stdout.write(
      `${label}(${log.sourceUpdatedOn} 갱신): ${log.outcome}, 추가 ${inserted}건, 수정 ${revised}건, 보류 ${held}건\n`
    )
    return "ok"
  } catch (error) {
    if (error instanceof FredKeyMissingError) {
      process.stdout.write(`${label}: 건너뜀 — ${error.message}\n`)
      return "skipped"
    }
    console.error(`[prices-backfill] ${label} failed:`, messageOf(error))
    return "failed"
  }
}

function messageOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  const inner: unknown = (error as { cause?: unknown }).cause
  return inner instanceof Error
    ? `${error.message} — ${inner.message}`
    : error.message
}

main().catch((error: unknown) => {
  console.error("[prices-backfill]", messageOf(error))
  process.exit(1)
})
