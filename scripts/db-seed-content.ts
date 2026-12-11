// `npm run db:seed`를 먼저 돌려 둔다. `.env.local`을 읽되 이미 설정된 환경변수가 우선한다.
import { existsSync } from "node:fs"

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")

  const { getDb } = await import("../db")
  const { seedContent } = await import("../db/seed/seed-content")
  const result = await seedContent(getDb())
  process.stdout.write(
    `콘텐츠 시드: 자원 ${result.resources}개(검수 완료라 건너뜀 ${result.skippedReviewed}개), 종목 ${result.stocks}개, 노출 ${result.exposures}개\n`
  )
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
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
