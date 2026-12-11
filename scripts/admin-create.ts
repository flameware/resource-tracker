/**
 * 관리자 계정을 만들거나 비밀번호를 바꾼다.
 *
 *   npm run admin:create                          # 이메일·비밀번호를 묻는다
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:create
 *   printf '%s\n%s\n' "$EMAIL" "$PASSWORD" | npm run admin:create
 *
 * 이미 있는 이메일이면 비밀번호만 바꾸고 기존 세션을 끊는다. `.env.local`을 읽되 이미 설정된
 * 환경변수가 우선한다. 비밀번호는 출력하지 않는다.
 */
import { existsSync } from "node:fs"
import { createInterface } from "node:readline/promises"

async function readCredentials() {
  let email = process.env.ADMIN_EMAIL
  let password = process.env.ADMIN_PASSWORD
  if (email && password) return { email, password }

  const rl = createInterface({
    input: process.stdin,
    output: process.stderr,
    terminal: false,
  })
  const lines = rl[Symbol.asyncIterator]()
  async function ask(prompt: string) {
    if (process.stdin.isTTY) process.stderr.write(prompt)
    const { value, done } = await lines.next()
    return done ? "" : String(value).trim()
  }
  try {
    email ||= await ask("이메일: ")
    // 터미널에서 입력하면 화면에 보인다. 감추려면 ADMIN_PASSWORD로 넘긴다.
    password ||= await ask("비밀번호(8자 이상): ")
  } finally {
    rl.close()
  }
  if (!email || !password) throw new Error("이메일과 비밀번호가 필요하다")
  return { email, password }
}

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local")
  const credentials = await readCredentials()

  // `@/db`는 import만으로는 DATABASE_URL을 요구하지 않지만, env를 읽은 뒤에 불러 순서를 분명히 한다.
  const { getDb } = await import("../db")
  const { upsertAdmin } = await import("../lib/auth/admin-account")
  const result = await upsertAdmin(getDb(), credentials)
  process.stdout.write(
    result === "created"
      ? `관리자 계정을 만들었다: ${credentials.email.trim().toLowerCase()}\n`
      : `비밀번호를 바꿨다: ${credentials.email.trim().toLowerCase()}\n`
  )
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(
      "[admin-create]",
      error instanceof Error ? error.message : error
    )
    process.exit(1)
  })
