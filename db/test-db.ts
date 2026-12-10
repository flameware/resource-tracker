/**
 * 테스트용 DB. 외부 프로세스·네트워크 없이 WASM Postgres(PGlite)를 같은 프로세스에 띄우고
 * `drizzle/`의 마이그레이션을 적용한다(investmentdiary와 같은 방법).
 *
 * 테스트 파일 밖에서 import하지 않는다 — `@electric-sql/pglite`는 devDependency다.
 */
import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

import * as schema from "./schema"

export async function createTestDb() {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: "drizzle" })
  return db
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>

/** Drizzle은 DB 에러를 감싼다. 위반한 제약 이름을 `cause.message`에서 꺼낸다. */
export async function violatedConstraint(
  run: Promise<unknown>
): Promise<string> {
  try {
    await run
  } catch (error) {
    const wrapped = error as { cause?: unknown }
    const cause = wrapped.cause instanceof Error ? wrapped.cause : error
    const message = cause instanceof Error ? cause.message : String(cause)
    const match = /constraint "([^"]+)"/.exec(message)
    if (match?.[1]) return match[1]
    if (/null value in column "([^"]+)"/.test(message)) {
      return `not_null:${/null value in column "([^"]+)"/.exec(message)?.[1]}`
    }
    return `<no constraint in: ${message}>`
  }
  return "<no error>"
}
