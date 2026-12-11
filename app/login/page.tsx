import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { LoginForm } from "@/components/admin/login-form"
import { getAdminSession } from "@/lib/auth/guard"
import { afterLoginPath } from "@/lib/auth/paths"

export const metadata: Metadata = {
  title: "관리자 로그인 · 자원 트래커",
  robots: { index: false },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { next } = await searchParams
  const target = typeof next === "string" ? next : undefined
  if (await getAdminSession()) redirect(afterLoginPath(target))

  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center gap-6 px-4">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold">관리자 로그인</h1>
        <p className="text-sm text-muted-foreground">
          자원 트래커 관리 화면은 관리자만 들어갈 수 있습니다.
        </p>
      </header>
      <LoginForm next={target} />
    </main>
  )
}
