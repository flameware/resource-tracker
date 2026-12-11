import { asc, desc, eq } from "drizzle-orm"

import type { ChangeSummary } from "@/lib/prices/change-rate"

import { getDb, type Db } from "../index"
import { listChangeSummaries } from "../queries/prices"
import { resources, watchlist } from "../schema"
import { rejected, type MutationResult } from "./mutation-result"

export type WatchedResource = {
  slug: string
  nameKo: string
  symbol: string | null
  change: ChangeSummary | null
}

// 관심 여부는 공개 페이지에 나오지 않으므로 다시 만들 공개 경로가 없다.
export async function setWatched(
  slug: string,
  watched: boolean,
  db: Db = getDb()
): Promise<MutationResult> {
  const [resource] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.slug, slug))
  if (!resource) return rejected("자원을 찾을 수 없습니다.")

  if (watched) {
    await db
      .insert(watchlist)
      .values({ resourceId: resource.id })
      .onConflictDoNothing()
  } else {
    await db.delete(watchlist).where(eq(watchlist.resourceId, resource.id))
  }
  return { ok: true, revalidate: [] }
}

export async function isWatched(
  resourceId: number,
  db: Db = getDb()
): Promise<boolean> {
  const rows = await db
    .select({ resourceId: watchlist.resourceId })
    .from(watchlist)
    .where(eq(watchlist.resourceId, resourceId))
  return rows.length > 0
}

export async function listWatchlist(
  db: Db = getDb()
): Promise<WatchedResource[]> {
  const [rows, changes] = await Promise.all([
    db
      .select({
        slug: resources.slug,
        nameKo: resources.nameKo,
        symbol: resources.symbol,
      })
      .from(watchlist)
      .innerJoin(resources, eq(resources.id, watchlist.resourceId))
      .orderBy(desc(watchlist.createdAt), asc(resources.slug)),
    listChangeSummaries(db),
  ])
  return rows.map((row) => ({ ...row, change: changes.get(row.slug) ?? null }))
}
