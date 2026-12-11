import { NON_ELEMENTS_PATH } from "@/lib/non-elements"
import { SEARCH_INDEX_PATH } from "@/lib/search"
import { stockDetailHref } from "@/lib/stocks"

import type { Market, ResourceKind } from "../schema"

export type Failure = { ok: false; error: string }

export type MutationResult = { ok: true; revalidate: string[] } | Failure

export function rejected(error: string): Failure {
  return { ok: false, error }
}

export function resourcePaths(slugs: Iterable<string>): string[] {
  const unique = [...new Set(slugs)].sort()
  if (unique.length === 0) return []
  return ["/", ...unique.map((slug) => `/resources/${slug}`)]
}

export function stockPaths(
  list: Iterable<{ market: Market; ticker: string }>
): string[] {
  const details = [...list].map((s) => stockDetailHref(s.market, s.ticker))
  return [SEARCH_INDEX_PATH, "/stocks", ...[...new Set(details)].sort()]
}

// 가격이 바뀌면 그 자원이 비원소일 때 비원소 탭의 색도 바뀐다.
export function pricePaths(
  changed: readonly { slug: string; kind: ResourceKind }[]
): string[] {
  const paths = resourcePaths(changed.map((r) => r.slug))
  if (changed.some((r) => r.kind === "non_element")) {
    paths.splice(1, 0, NON_ELEMENTS_PATH)
  }
  return paths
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
