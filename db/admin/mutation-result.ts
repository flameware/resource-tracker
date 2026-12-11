/**
 * 관리 화면 쓰기의 결과. 성공하면 다시 생성할 공개 경로를 함께 돌려주고, 규칙에 어긋나면
 * 화면에 그대로 보일 문장을 돌려준다. `revalidatePath`는 부르는 쪽(서버 액션)이 한다.
 */
export type MutationResult =
  { ok: true; revalidate: string[] } | { ok: false; error: string }

export function rejected(error: string): MutationResult {
  return { ok: false, error }
}

/** 자원 상세 경로와 홈. 같은 자원이 여러 번 나와도 한 번씩만 담고, 자원이 없으면 비운다. */
export function resourcePaths(slugs: Iterable<string>): string[] {
  const unique = [...new Set(slugs)].sort()
  if (unique.length === 0) return []
  return ["/", ...unique.map((slug) => `/resources/${slug}`)]
}

/** Postgres unique_violation(23505)인지. Drizzle은 드라이버 에러를 `cause`로 감싼다. */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  for (let e: unknown = error; e; e = (e as { cause?: unknown }).cause) {
    const {
      code,
      constraint: name,
      message,
    } = e as {
      code?: string
      constraint?: string
      message?: string
    }
    if (
      code === "23505" &&
      (name === constraint || message?.includes(constraint))
    )
      return true
  }
  return false
}
