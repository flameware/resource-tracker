import { asc, desc, eq } from "drizzle-orm"

import type { ChangeSummary } from "@/lib/prices/change-rate"

import { getDb, type Db } from "../index"
import { listChangeSummaries } from "../queries/prices"
import { resources, watchlist } from "../schema"
import type { MutationResult } from "./mutation-result"
import { withResource } from "./resource-lookup"

const WATCHLIST_PATH = "/admin/watchlist"

export type WatchedResource = {
  slug: string
  nameKo: string
  symbol: string | null
  change: ChangeSummary | null
}

// 관심 여부는 공개 페이지에 나오지 않아 관심 목록 화면만 다시 만든다.
export async function setWatched(
  slug: string,
  watched: boolean,
  db: Db = getDb()
): Promise<MutationResult> {
  return withResource(slug, db, async (resourceId) => {
    if (watched) {
      await db.insert(watchlist).values({ resourceId }).onConflictDoNothing()
    } else {
      await db.delete(watchlist).where(eq(watchlist.resourceId, resourceId))
    }
    return { ok: true, revalidate: [WATCHLIST_PATH] } as const
  })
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
