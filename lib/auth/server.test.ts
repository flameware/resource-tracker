import { beforeEach, describe, expect, it } from "vitest"

import { createTestDb } from "@/db/test-db"

import { createAuth } from "./server"

describe("createAuth", () => {
  let auth: ReturnType<typeof createAuth>

  beforeEach(async () => {
    auth = createAuth(await createTestDb())
  })

  it("가입 요청을 거부한다", async () => {
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "intruder",
          email: "intruder@example.com",
          password: "long-enough-password",
        }),
      })
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({
      code: "EMAIL_PASSWORD_SIGN_UP_DISABLED",
    })
  })
})
