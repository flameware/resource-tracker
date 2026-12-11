// proxy.ts도 읽으므로 서버 전용 모듈(DB, next/headers)을 import하지 않는다.
export const LOGIN_PATH = "/login"
export const ADMIN_HOME = "/admin"

export function isPublicPath(pathname: string): boolean {
  if (pathname === LOGIN_PATH) return false
  return pathname !== ADMIN_HOME && !pathname.startsWith(`${ADMIN_HOME}/`)
}

// `next`는 누구나 바꿀 수 있으므로 `/admin` 아래만 받는다(열린 리디렉트 방지).
export function afterLoginPath(next: unknown): string {
  if (typeof next !== "string") return ADMIN_HOME
  if (next !== ADMIN_HOME && !next.startsWith(`${ADMIN_HOME}/`))
    return ADMIN_HOME
  // `/admin/../x`나 `/admin/\evil` 같은 꼼수는 URL로 풀어 다시 확인한다.
  const resolved = new URL(next, "http://localhost").pathname
  if (resolved !== ADMIN_HOME && !resolved.startsWith(`${ADMIN_HOME}/`))
    return ADMIN_HOME
  return resolved
}
