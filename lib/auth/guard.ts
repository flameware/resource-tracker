import { headers as requestHeaders } from "next/headers"
import { redirect } from "next/navigation"

import { LOGIN_PATH } from "./paths"
import { getAuth, type Auth } from "./server"

type GuardOptions = {
  auth?: Auth
  headers?: Headers
}

export type AdminSession = NonNullable<
  Awaited<ReturnType<Auth["api"]["getSession"]>>
>

export async function getAdminSession(
  headers?: Headers,
  auth?: Auth
): Promise<AdminSession | null> {
  // 헤더를 먼저 읽는다. 빌드의 프리렌더는 여기서 멈추므로 비밀값 없는 빌드에서도 인스턴스를 만들지 않는다.
  const incoming = headers ?? (await requestHeaders())
  return (auth ?? getAuth()).api.getSession({ headers: incoming })
}

// 서버 액션은 화면과 상관없이 POST로 불릴 수 있어 쓰기마다 부른다. redirect를 던지므로 try 밖에서,
// 공개 페이지에서는 부르지 않는다(헤더를 읽으면 정적 생성에서 빠진다).
export async function requireAdmin(
  options: GuardOptions = {}
): Promise<AdminSession> {
  const session = await getAdminSession(options.headers, options.auth)
  if (!session) redirect(LOGIN_PATH)
  return session
}
