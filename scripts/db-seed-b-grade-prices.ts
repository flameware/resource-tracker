// `npm run db:seed`를 먼저 돌려 둔다. 자원을 자동 수집으로 옮겼으면 `npm run prices:backfill`보다 먼저 돌려야
// 남은 USGS 연평균 행이 지워져 그 해 12월이 자동 값으로 채워진다(백필은 남아 있으면 멈춘다).
// `.env.local`을 읽되 이미 설정된 환경변수가 우선한다.
import { existsSync } from "node:fs"

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")

  const { getDb } = await import("../db")
  const { seedBGradePrices } = await import("../db/seed/seed-b-grade-prices")
  const result = await seedBGradePrices(getDb())
  process.stdout.write(
    `B등급 초기 가격 시드: 자원 ${result.resources}개, 월 가격 ${result.prices}개, 목록에서 빠진 자원의 시드 행 ${result.removed}개 삭제(관리 화면에서 넣은 값은 건드리지 않음)\n`
  )
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    const inner: unknown =
      error instanceof Error ? (error as { cause?: unknown }).cause : undefined
    const cause = inner instanceof Error ? ` — ${inner.message}` : ""
    console.error(
      "[db-seed-b-grade-prices]",
      error instanceof Error ? error.message : error,
      cause
    )
    process.exit(1)
  })
