import { randomUUID } from "node:crypto"

import { hashPassword } from "better-auth/crypto"
import { and, eq } from "drizzle-orm"

import { schema, type Db } from "@/db"

import { MIN_PASSWORD_LENGTH } from "./server"

export type AdminCredentials = { email: string; password: string }

const CREDENTIAL = "credential"

// 가입이 닫혀 `signUpEmail`을 못 쓰므로, Better Auth가 로그인 때 읽는 모양(user + credential
// account)으로 직접 넣는다. 이미 있으면 비밀번호만 바꾸고 세션을 지운다.
export async function upsertAdmin(
  db: Db,
  credentials: AdminCredentials
): Promise<"created" | "updated"> {
  // Better Auth는 로그인할 때 이메일을 소문자로 바꿔 찾는다.
  const email = credentials.email.trim().toLowerCase()
  const { password } = credentials
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("이메일 형식이 아니다")
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 한다`)
  }
  const hash = await hashPassword(password)

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.email, email))

    if (!existing) {
      const id = randomUUID()
      await tx.insert(schema.user).values({
        id,
        name: email.split("@")[0] ?? email,
        email,
        emailVerified: true,
      })
      await tx.insert(schema.account).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        providerId: CREDENTIAL,
        password: hash,
      })
      return "created"
    }

    const updated = await tx
      .update(schema.account)
      .set({ password: hash, updatedAt: new Date() })
      .where(
        and(
          eq(schema.account.userId, existing.id),
          eq(schema.account.providerId, CREDENTIAL)
        )
      )
      .returning({ id: schema.account.id })
    if (updated.length === 0) {
      await tx.insert(schema.account).values({
        id: randomUUID(),
        userId: existing.id,
        accountId: existing.id,
        providerId: CREDENTIAL,
        password: hash,
      })
    }
    await tx
      .delete(schema.session)
      .where(eq(schema.session.userId, existing.id))
    return "updated"
  })
}
