/**
 * `/admin` 아래 요청을 먼저 걸러 로그인 페이지로 보낸다(Next 16의 Proxy, 예전 middleware).
 *
 * 여기서는 세션 쿠키가 **있는지만** 본다 — DB를 읽지 않는 낙관적 확인이다. 쿠키가 진짜인지는
 * 관리 레이아웃·페이지와 서버 액션의 `requireAdmin()`이 확인한다(lib/auth/guard.ts).
 * 공개 페이지는 matcher 밖이라 이 파일의 영향을 받지 않는다.
 */
import { getSessionCookie } from "better-auth/cookies"
import { NextResponse, type NextRequest } from "next/server"

import { LOGIN_PATH } from "@/lib/auth/paths"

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
