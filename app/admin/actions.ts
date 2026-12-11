"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { LOGIN_PATH } from "@/lib/auth/paths"
import { getAuth } from "@/lib/auth/server"

export async function signOut() {
  // 세션이 이미 없어도 로그인 페이지로 보내면 그만이라 실패는 삼킨다.
  await getAuth()
    .api.signOut({ headers: await headers() })
    .catch(() => undefined)
  redirect(LOGIN_PATH)
}
