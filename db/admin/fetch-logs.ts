/** 관리 화면의 수집 로그 읽기. 로그를 쓰는 쪽은 `db/prices/fetch-log.ts`다. */
import { desc, max, ne } from "drizzle-orm"

import { getDb, type Db } from "../index"
import * as schema from "../schema"

export type FetchLog = typeof schema.fetchLogs.$inferSelect

export async function listFetchLogs(
  { limit = 50 }: { limit?: number } = {},
  db: Db = getDb()
): Promise<FetchLog[]> {
  return db
    .select()
    .from(schema.fetchLogs)
    .orderBy(desc(schema.fetchLogs.ranAt), desc(schema.fetchLogs.id))
    .limit(limit)
}

export type SourceSuccess = {
  source: schema.PriceSource
  ranAt: Date | null
}

/** 출처마다 마지막 성공(updated·unchanged) 시각. `PRICE_SOURCES` 순서다. */
export async function lastSuccessBySource(
  db: Db = getDb()
): Promise<SourceSuccess[]> {
  const rows = await db
    .select({
      source: schema.fetchLogs.source,
      ranAt: max(schema.fetchLogs.ranAt),
    })
    .from(schema.fetchLogs)
    .where(ne(schema.fetchLogs.outcome, "failed"))
    .groupBy(schema.fetchLogs.source)
  const bySource = new Map(rows.map((r) => [r.source, r.ranAt]))
  return schema.PRICE_SOURCES.map((source) => ({
    source,
    ranAt: bySource.get(source) ?? null,
  }))
}
