import { and, asc, eq, sql } from "drizzle-orm"

import {
  CHANGE_PERIODS,
  changeRates,
  type ChangeSummary,
  type PricePoint,
} from "@/lib/prices/change-rate"

import { getDb, type Db } from "../index"
import { prices, resources } from "../schema"

export type PriceHistory = {
  points: PricePoint[]
  summary: ChangeSummary
  /** 최신 확정 가격의 `prices.source`. */
  source: string
}

/** 한 자원의 확정 월 가격 전체(오래된 순). 확정 가격이 없으면 null. */
export async function getPriceHistory(
  slug: string,
  db: Db = getDb()
): Promise<PriceHistory | null> {
  const rows = await db
    .select({
      month: prices.month,
      value: prices.value,
      source: prices.source,
    })
    .from(prices)
    .innerJoin(resources, eq(resources.id, prices.resourceId))
    .where(and(eq(resources.slug, slug), eq(prices.status, "confirmed")))
    .orderBy(asc(prices.month))

  const last = rows.at(-1)
  if (!last) return null
  const points = rows.map(({ month, value }) => ({ month, value: value! }))
  return {
    points,
    summary: changeRates(points.map((p) => ({ ...p, status: "confirmed" }))),
    source: last.source,
  }
}

/**
 * 확정 가격이 있는 모든 자원의 최신 가격과 변동률(slug별). 자원마다 최신 확정 월과 그 1개월·1년·5년
 * 전 달만 읽는다.
 */
export async function listChangeSummaries(
  db: Db = getDb()
): Promise<Map<string, ChangeSummary>> {
  const latest = db.$with("latest").as(
    db
      .select({
        resourceId: prices.resourceId,
        month: sql<string>`max(${prices.month})`.as("latest_month"),
      })
      .from(prices)
      .where(eq(prices.status, "confirmed"))
      .groupBy(prices.resourceId)
  )
  const compared = sql.join(
    [
      sql`${latest.month}`,
      ...CHANGE_PERIODS.map(
        ({ months }) =>
          sql`(${latest.month} - make_interval(months => ${months}))::date`
      ),
    ],
    sql`, `
  )

  const rows = await db
    .with(latest)
    .select({
      slug: resources.slug,
      month: prices.month,
      value: prices.value,
      status: prices.status,
    })
    .from(prices)
    .innerJoin(latest, eq(latest.resourceId, prices.resourceId))
    .innerJoin(resources, eq(resources.id, prices.resourceId))
    .where(
      and(eq(prices.status, "confirmed"), sql`${prices.month} in (${compared})`)
    )

  const bySlug = new Map<string, typeof rows>()
  for (const row of rows) {
    const list = bySlug.get(row.slug)
    if (list) list.push(row)
    else bySlug.set(row.slug, [row])
  }
  return new Map([...bySlug].map(([slug, list]) => [slug, changeRates(list)]))
}
