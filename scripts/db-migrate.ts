/**
 * `drizzle/`의 마이그레이션을 `DATABASE_URL`에 적용한다. investmentdiary의 같은 스크립트를 옮겨 왔다.
 *
 *   npm run db:migrate
 *
 * `drizzle-kit migrate`를 쓰지 않는 이유: 자체 CA(`DATABASE_SSL_CA`)로 TLS 접속하는 Lightsail DB에서
 * 적용할 마이그레이션이 없을 때조차 exit 1로 끝났고, 원인을 한 줄도 출력하지 않았다. 같은 폴더를
 * drizzle-orm의 마이그레이터에 넘기면 성공한다 — 기록 테이블(`drizzle.__drizzle_migrations`)도 같으니
 * 두 도구가 서로의 기록을 읽는다. 접속 설정은 앱 Pool과 같은 `pgConnection`이다.
 *
 * `.env.local`을 읽되, 이미 설정된 환경변수가 우선한다.
 */
import { existsSync } from 'node:fs'

import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

import { pgConnection } from '../db/connection'

async function appliedCount(db: ReturnType<typeof drizzle>): Promise<number> {
  const result = await db.execute<{ n: number }>(sql`
    select case when to_regclass('drizzle.__drizzle_migrations') is null then 0
                else (select count(*)::int from drizzle.__drizzle_migrations) end as n`)
  return result.rows[0]?.n ?? 0
}

async function main() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local')
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  if (!existsSync('./drizzle/meta/_journal.json')) {
    process.stdout.write('마이그레이션: drizzle/에 아직 없음 (npm run db:generate로 만든다)\n')
    return
  }

  const pool = new Pool(pgConnection(url, process.env.DATABASE_SSL_CA))
  try {
    const db = drizzle(pool)
    const before = await appliedCount(db)
    await migrate(db, { migrationsFolder: './drizzle' })
    const after = await appliedCount(db)
    process.stdout.write(`마이그레이션: ${after - before}개 적용 (기록 ${after}개)\n`)
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  // drizzle은 pg 에러를 cause에 싣는다.
  const inner: unknown = error instanceof Error ? (error as { cause?: unknown }).cause : undefined
  const cause = inner instanceof Error ? ` — ${inner.message}` : ''
  console.error('[db-migrate]', error instanceof Error ? error.message : error, cause)
  process.exit(1)
})
