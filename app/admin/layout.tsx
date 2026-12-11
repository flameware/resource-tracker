import type { Metadata } from "next"
import Link from "next/link"

import { AdminNav } from "@/components/admin/admin-nav"
import { Button } from "@/components/ui/button"
import { requireAdmin } from "@/lib/auth/guard"

import { signOut } from "./actions"

export const metadata: Metadata = {
  title: "관리 · 자원 트래커",
  robots: { index: false },
}

// 레이아웃은 클라이언트 이동 때 다시 렌더되지 않는다. 데이터를 읽거나 쓰는 페이지·서버 액션은
// 각자 `requireAdmin()`을 다시 부른다.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = await requireAdmin()

  return (
    <div className="mx-auto flex min-h-svh max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/admin" className="font-heading text-lg font-semibold">
            관리
          </Link>
          <AdminNav />
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>{user.email}</span>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              로그아웃
            </Button>
          </form>
        </div>
      </header>
      <main className="flex flex-col gap-4">{children}</main>
    </div>
  )
}
