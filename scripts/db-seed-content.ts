/**
 * A등급 자원의 공부 콘텐츠·노출 초안을 `DATABASE_URL`에 적재한다. 여러 번 돌려도 결과가 같고,
 * 검수 완료된 콘텐츠와 노출은 덮어쓰지 않는다. `npm run db:seed`를 먼저 돌려 둔다.
 *
 *   npm run db:seed:content
 *
 * `.env.local`을 읽되, 이미 설정된 환경변수가 우선한다.
 */
import { existsSync } from "node:fs"

import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { pgConnection } from "../db/connection"
import * as schema from "../db/schema"
import { seedContent } from "../db/seed/seed-content"

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")

  const pool = new Pool(pgConnection(url, process.env.DATABASE_SSL_CA))
  try {
    const result = await seedContent(drizzle(pool, { schema }))
    process.stdout.write(
      `콘텐츠 시드: 자원 ${result.resources}개(검수 완료라 건너뜀 ${result.skippedReviewed}개), 종목 ${result.stocks}개, 노출 ${result.exposures}개\n`
    )
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  const inner: unknown =
    error instanceof Error ? (error as { cause?: unknown }).cause : undefined
  const cause = inner instanceof Error ? ` — ${inner.message}` : ""
  console.error(
    "[db-seed-content]",
    error instanceof Error ? error.message : error,
    cause
  )
  process.exit(1)
})
