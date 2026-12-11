export type MutationResult =
  { ok: true; revalidate: string[] } | { ok: false; error: string }

export function rejected(error: string): MutationResult {
  return { ok: false, error }
}

export function resourcePaths(slugs: Iterable<string>): string[] {
  const unique = [...new Set(slugs)].sort()
  if (unique.length === 0) return []
  return ["/", ...unique.map((slug) => `/resources/${slug}`)]
}

// Drizzle은 드라이버 에러를 `cause`로 감싼다.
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
