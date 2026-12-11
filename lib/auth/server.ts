/**
 * 관리자 로그인(Better Auth). 서버 전용 — 클라이언트 컴포넌트에서 import하지 않는다.
 *
 * 인스턴스는 `getAuth()`로 처음 쓸 때 만든다. `betterAuth()`는 만들자마자 DB 어댑터와 비밀값을
 * 확인하므로, 모듈 최상위에서 부르면 `DATABASE_URL`·`BETTER_AUTH_SECRET` 없는 빌드가 깨진다
 * (db/index.ts의 `getDb()`와 같은 이유).
 *
 * - 이메일·비밀번호만, 가입은 닫혀 있다. 계정은 `npm run admin:create`로 만든다.
 * - 세션 쿠키 캐시는 켜지 않는다. 관리자 한 명이라 DB 조회가 부담되지 않고, 비밀번호를 바꾸며
 *   지운 세션이 캐시 만료까지 살아 있는 일이 없다.
 * - `nextCookies()`는 서버 액션에서 `auth.api.signInEmail` 등이 내준 쿠키를 응답에 싣는다.
 *   플러그인 목록의 마지막에 둔다.
 */
import { betterAuth } from "better-auth/minimal"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"

import { getDb, schema, type Db } from "@/db"

export const MIN_PASSWORD_LENGTH = 8

export function createAuth(db: Db) {
  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins:
      process.env.NODE_ENV === "production"
        ? []
        : ["http://localhost:3000", "http://127.0.0.1:3000"],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
    },
    plugins: [nextCookies()],
  })
}

export type Auth = ReturnType<typeof createAuth>

let cached: Auth | undefined

export function getAuth(): Auth {
  cached ??= createAuth(getDb())
  return cached
}
