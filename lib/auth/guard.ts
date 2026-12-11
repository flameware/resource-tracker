/**
 * 관리자 세션 확인. 쓰기 경로마다 직접 부른다 — `proxy.ts`와 `/admin` 레이아웃의 확인만으로는
 * 막지 못한다. 서버 액션은 화면과 상관없이 POST로 바로 불릴 수 있다(Next 문서 data-security).
 *
 *   // 서버 액션·관리 페이지
 *   "use server"
 *   export async function saveNote(formData: FormData) {
 *     await requireAdmin()            // 세션이 없으면 /login으로 redirect (여기서 멈춘다)
 *     ...
 *   }
 *
 *   // Route Handler
 *   const session = await getAdminSession(request.headers)
 *   if (!session) return new Response("Unauthorized", { status: 401 })
 *
 * `requireAdmin()`은 `redirect()`를 던지므로 `try` 블록 밖에서 부른다.
 * 공개 페이지에서는 부르지 않는다 — 요청 헤더를 읽는 순간 그 페이지는 정적 생성에서 빠진다.
 */
import { headers as requestHeaders } from "next/headers"
import { redirect } from "next/navigation"

import { LOGIN_PATH } from "./paths"
import { getAuth, type Auth } from "./server"

type GuardOptions = {
  /** 테스트용. 기본은 `getAuth()`. */
  auth?: Auth
  /** 기본은 현재 요청의 헤더(`next/headers`). */
  headers?: Headers
}

export type AdminSession = NonNullable<
  Awaited<ReturnType<Auth["api"]["getSession"]>>
>

/** 로그인한 관리자의 세션, 없으면 `null`. */
export async function getAdminSession(
  headers?: Headers,
  auth?: Auth
): Promise<AdminSession | null> {
  // 헤더를 먼저 읽는다. 빌드의 프리렌더는 여기서 멈추므로 비밀값 없는 빌드에서도 인스턴스를 만들지 않는다.
  const incoming = headers ?? (await requestHeaders())
  return (auth ?? getAuth()).api.getSession({ headers: incoming })
}

/** 로그인한 관리자의 세션을 돌려준다. 없으면 로그인 페이지로 보낸다. */
export async function requireAdmin(
  options: GuardOptions = {}
): Promise<AdminSession> {
  const session = await getAdminSession(options.headers, options.auth)
  if (!session) redirect(LOGIN_PATH)
  return session
}
