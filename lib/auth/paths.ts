/** 인증 관련 경로. proxy.ts도 읽으므로 서버 전용 모듈(DB, next/headers)을 import하지 않는다. */

export const LOGIN_PATH = "/login"
export const ADMIN_HOME = "/admin"

/**
 * 로그인 뒤 돌아갈 곳. 쿼리의 `next`는 누구나 바꿀 수 있으므로 `/admin` 아래 경로만 받는다
 * (다른 사이트로 보내는 열린 리디렉트를 막는다).
 */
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
