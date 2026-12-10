/**
 * 서버 전용 DB 핸들. 브라우저 번들에 들어가면 안 된다 — `pg`는 Node 소켓을 쓴다.
 *
 * Pool은 처음 쓸 때 만든다. 모듈을 읽는 시점에 `DATABASE_URL`을 요구하면 그 값이 없는
 * 프리뷰 빌드가 실패한다(investmentdiary에서 겪은 문제).
 *
 * `max`가 3인 이유: DB는 여러 앱이 함께 쓰는 Lightsail VM이고 `max_connections`가 50이다.
 * Vercel 인스턴스가 여럿 떠도 그 안에 들어가도록 작게 둔다(docs/adr/0001).
 * 빌드(정적 생성) 중에는 작업자마다 1개다. 작업자 수는 next.config.ts가 2개로 묶는다.
 *
 * TLS: `DATABASE_URL`에 `sslmode=verify-full`, 서버 CA는 `DATABASE_SSL_CA`에 PEM 본문으로 넘긴다.
 * URL의 `sslmode`가 CA를 덮어쓰는 문제는 `./connection`이 막는다.
 */
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { pgConnection } from "./connection"
import * as schema from "./schema"

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`[db] ${name} is not set`)
  return value
}

// dev의 HMR이 모듈을 다시 평가해도 Pool이 늘어나지 않게 globalThis에 건다.
const globalForDb = globalThis as typeof globalThis & {
  __resourceTrackerPool?: Pool
}

function getPool(): Pool {
  if (!globalForDb.__resourceTrackerPool) {
    globalForDb.__resourceTrackerPool = new Pool({
      ...pgConnection(requireEnv("DATABASE_URL"), process.env.DATABASE_SSL_CA),
      max: process.env.NEXT_PHASE === "phase-production-build" ? 1 : 3,
      idleTimeoutMillis: 30_000,
    })
  }
  return globalForDb.__resourceTrackerPool
}

let cached: NodePgDatabase<typeof schema> | undefined

export function getDb(): NodePgDatabase<typeof schema> {
  cached ??= drizzle(getPool(), { schema })
  return cached
}

/**
 * 쿼리를 받는 함수가 요구하는 핸들 타입. 트랜잭션 핸들과 테스트용 PGlite 핸들도 받을 수 있게
 * node-postgres 전용 타입이 아니라 공통 베이스를 쓴다.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>
export { schema }
