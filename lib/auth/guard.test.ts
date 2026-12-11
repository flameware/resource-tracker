import { beforeEach, describe, expect, it } from "vitest"

import { createTestDb } from "@/db/test-db"

import { upsertAdmin } from "./admin-account"
import { requireAdmin } from "./guard"
import { createAuth, type Auth } from "./server"

/** `redirect()`가 던지는 에러의 digest에서 목적지를 꺼낸다. */
async function redirectTarget(run: Promise<unknown>): Promise<string> {
  try {
    await run
  } catch (error) {
    const digest = (error as { digest?: string }).digest ?? ""
    if (digest.startsWith("NEXT_REDIRECT")) return digest.split(";")[2] ?? ""
    throw error
  }
  return "<no redirect>"
}

describe("requireAdmin", () => {
  let auth: Auth

  beforeEach(async () => {
    const db = await createTestDb()
    auth = createAuth(db)
    await upsertAdmin(db, {
      email: "admin@example.com",
      password: "first-password",
    })
  })

  it("세션이 없으면 로그인 페이지로 보낸다", async () => {
    expect(
      await redirectTarget(requireAdmin({ auth, headers: new Headers() }))
    ).toBe("/login")
  })

  it("위조한 세션 쿠키도 로그인 페이지로 보낸다", async () => {
    const headers = new Headers({
      cookie: "better-auth.session_token=forged.value",
    })
    expect(await redirectTarget(requireAdmin({ auth, headers }))).toBe("/login")
  })

  it("로그인했으면 세션을 돌려준다", async () => {
    const signedIn = await auth.api.signInEmail({
      body: { email: "admin@example.com", password: "first-password" },
      returnHeaders: true,
    })
    const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""

    const session = await requireAdmin({
      auth,
      headers: new Headers({ cookie }),
    })
    expect(session.user.email).toBe("admin@example.com")
  })
})
