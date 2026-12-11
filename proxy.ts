import { getSessionCookie } from "better-auth/cookies"
import { NextResponse, type NextRequest } from "next/server"

import { LOGIN_PATH } from "@/lib/auth/paths"

// 세션 쿠키가 있는지만 보는 낙관적 확인이다. 진짜인지는 `requireAdmin()`이 확인한다.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next()

  const login = new URL(LOGIN_PATH, request.url)
  login.searchParams.set("next", request.nextUrl.pathname)
  return NextResponse.redirect(login)
}

export const config = {
  // `:path*`는 0개 이상이라 `/admin` 자체도 포함한다.
  matcher: ["/admin/:path*"],
}
