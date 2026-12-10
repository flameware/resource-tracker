import { defineConfig } from "drizzle-kit"

import { pgConnection } from "./db/connection"

// 스키마의 정본은 db/schema.ts, 마이그레이션은 drizzle/.
// `npm run db:generate`는 DB 없이 돈다. 적용(`npm run db:migrate`)은 drizzle-kit이 아니라
// scripts/db-migrate.ts다 — 이 파일의 dbCredentials는 `drizzle-kit pull`·`studio`만 쓴다.
const { connectionString, ssl } = pgConnection(
  process.env.DATABASE_URL ?? "",
  process.env.DATABASE_SSL_CA
)

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: connectionString,
    ...(ssl ? { ssl } : {}),
  },
  strict: true,
  verbose: true,
})
