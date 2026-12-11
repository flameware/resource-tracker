"use server"

import { APIError } from "better-auth/api"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { afterLoginPath } from "@/lib/auth/paths"
import { getAuth } from "@/lib/auth/server"

export type SignInState = { error?: string; email?: string }

export async function signIn(
  _previous: SignInState,
  formData: FormData
): Promise<SignInState> {
  const email = formData.get("email")
  const password = formData.get("password")
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email ||
    !password
  ) {
    return { error: "이메일과 비밀번호를 입력하세요." }
  }

  try {
    await getAuth().api.signInEmail({
      body: { email, password },
      headers: await headers(),
    })
  } catch (error) {
    if (error instanceof APIError) {
      return { error: "이메일이나 비밀번호가 맞지 않습니다.", email }
    }
    throw error
  }

  redirect(afterLoginPath(formData.get("next")))
}
