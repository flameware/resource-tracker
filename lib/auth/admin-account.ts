/**
 * 관리자 계정 만들기(`npm run admin:create`의 본체). 가입이 닫혀 있어 `auth.api.signUpEmail`은
 * 쓸 수 없으므로, Better Auth가 로그인 때 읽는 모양(`user` + `providerId: "credential"`인
 * `account`)으로 직접 넣는다. 해시는 Better Auth의 `hashPassword`(scrypt)라 로그인 검증과 같다.
 *
 * 이미 있는 이메일이면 비밀번호만 바꾸고 그 계정의 세션을 모두 지운다. 두 번 돌려도 안전하다.
 */
import { randomUUID } from "node:crypto"

import { hashPassword } from "better-auth/crypto"
import { and, eq } from "drizzle-orm"

import { schema, type Db } from "@/db"

import { MIN_PASSWORD_LENGTH } from "./server"

export type AdminCredentials = { email: string; password: string }

const CREDENTIAL = "credential"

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
      await tx
        .insert(schema.user)
        .values({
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
