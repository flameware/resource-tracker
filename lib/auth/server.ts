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
    // `nextCookies()`는 마지막 플러그인이어야 한다. 세션 쿠키 캐시는 켜지 않는다: 비밀번호를
    // 바꾸며 지운 세션이 캐시 만료까지 살아 있지 않게.
    plugins: [nextCookies()],
  })
}

export type Auth = ReturnType<typeof createAuth>

let cached: Auth | undefined

// `betterAuth()`는 만들자마자 DB와 비밀값을 확인하므로 처음 쓸 때 만든다(`getDb()`와 같은 이유).
export function getAuth(): Auth {
  cached ??= createAuth(getDb())
  return cached
}
