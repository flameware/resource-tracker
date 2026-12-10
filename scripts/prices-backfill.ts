/**
 * Pink Sheet 월별 과거 데이터 전체(1960년~)를 `DATABASE_URL`에 적재한다. 여러 번 돌려도 결과가 같다.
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
import { withFetchLog } from "../db/prices/fetch-log"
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
    const log = await withFetchLog(
      "pink_sheet",
      async () => {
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
      },
      db
    )
    const { inserted, revised, held } = log.result
    process.stdout.write(
      `Pink Sheet(${log.sourceUpdatedOn} 갱신): ${log.outcome}, 추가 ${inserted}건, 수정 ${revised}건, 보류 ${held}건\n`
    )

    const summary = await db.execute<{
      symbol: string
      rows: number
      held: number
      first: string
      last: string
      recent_confirmed: number
    }>(sql`
      select r.symbol, count(*)::int as rows,
             count(*) filter (where p.status = 'held')::int as held,
             min(p.month)::text as first, max(p.month)::text as last,
             count(*) filter (
               where p.status = 'confirmed'
                 and p.month > (select max(month) from prices q where q.resource_id = r.id) - interval '60 months'
             )::int as recent_confirmed
      from resources r join prices p on p.resource_id = r.id
      where r.price_source = 'pink_sheet'
      group by r.id, r.symbol order by r.atomic_number
    `)
    for (const r of summary.rows) {
      process.stdout.write(
        `  ${r.symbol.padEnd(2)} ${r.first}–${r.last} ${r.rows}개월, 보류 ${r.held}, 최근 60개월 중 확정 ${r.recent_confirmed}\n`
      )
    }
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  const inner: unknown =
    error instanceof Error ? (error as { cause?: unknown }).cause : undefined
  const cause = inner instanceof Error ? ` — ${inner.message}` : ""
  console.error(
    "[prices-backfill]",
    error instanceof Error ? error.message : error,
    cause
  )
  process.exit(1)
})
