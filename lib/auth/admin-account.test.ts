import { beforeEach, describe, expect, it } from "vitest"

import { createTestDb, type TestDb } from "@/db/test-db"

import { upsertAdmin } from "./admin-account"
import { createAuth, type Auth } from "./server"

const EMAIL = "admin@example.com"

async function signIn(auth: Auth, email: string, password: string) {
  const response = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
  )
  return response.status
}

describe("upsertAdmin", () => {
  let db: TestDb
  let auth: Auth

  beforeEach(async () => {
    db = await createTestDb()
    auth = createAuth(db)
  })

  it("새 계정을 만들고, 그 비밀번호로 로그인된다", async () => {
    expect(
      await upsertAdmin(db, { email: EMAIL, password: "first-password" })
    ).toBe("created")
    expect(await signIn(auth, EMAIL, "first-password")).toBe(200)
  })

  it("두 번 돌리면 비밀번호만 바뀐다", async () => {
    await upsertAdmin(db, { email: EMAIL, password: "first-password" })
    expect(
      await upsertAdmin(db, { email: EMAIL, password: "second-password" })
    ).toBe("updated")

    expect(await signIn(auth, EMAIL, "second-password")).toBe(200)
    expect(await signIn(auth, EMAIL, "first-password")).toBe(401)
  })

  it("이메일 대소문자·공백이 달라도 같은 계정으로 본다", async () => {
    await upsertAdmin(db, { email: EMAIL, password: "first-password" })
    expect(
      await upsertAdmin(db, {
        email: " Admin@Example.com ",
        password: "second-password",
      })
    ).toBe("updated")
    expect(await signIn(auth, EMAIL, "second-password")).toBe(200)
  })

  it("비밀번호를 바꾸면 기존 세션이 끊긴다", async () => {
    await upsertAdmin(db, { email: EMAIL, password: "first-password" })
    const signedIn = await auth.api.signInEmail({
      body: { email: EMAIL, password: "first-password" },
      returnHeaders: true,
    })
    const cookie = signedIn.headers.get("set-cookie") ?? ""
    const headers = new Headers({ cookie: cookie.split(";")[0] ?? "" })
    expect(await auth.api.getSession({ headers })).not.toBeNull()

    await upsertAdmin(db, { email: EMAIL, password: "second-password" })
    expect(await auth.api.getSession({ headers })).toBeNull()
  })

  it("너무 짧은 비밀번호와 잘못된 이메일은 거부한다", async () => {
    await expect(
      upsertAdmin(db, { email: EMAIL, password: "short" })
    ).rejects.toThrow(/8자/)
    await expect(
      upsertAdmin(db, { email: "not-an-email", password: "first-password" })
    ).rejects.toThrow(/이메일/)
  })
})
