/**
 * 118개 원소 자원과 카테고리를 `DATABASE_URL`에 적재한다. 여러 번 돌려도 결과가 같다.
 *
 *   npm run db:seed
 *
 * `.env.local`을 읽되, 이미 설정된 환경변수가 우선한다. 운영에 적용할 때는 `db:migrate`와 같이
 * `DATABASE_URL`과 `DATABASE_SSL_CA`를 앞에 붙여 넘긴다.
 */
import { existsSync } from "node:fs"

import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { pgConnection } from "../db/connection"
import * as schema from "../db/schema"
import { seedElements } from "../db/seed/seed-elements"

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")

  const pool = new Pool(pgConnection(url, process.env.DATABASE_SSL_CA))
  try {
    const result = await seedElements(drizzle(pool, { schema }))
    process.stdout.write(
      `시드: 원소 ${result.elements}개, 카테고리 ${result.categories}개, 카테고리 연결 ${result.links}개\n`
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
    "[db-seed]",
    error instanceof Error ? error.message : error,
    cause
  )
  process.exit(1)
})
