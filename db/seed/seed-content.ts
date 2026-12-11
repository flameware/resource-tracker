// 산업·종목은 없을 때만 넣어 관리자가 고친 값을 지키고, 노출은 시드에 있는 초안만 쓴다(검수 완료와
// 관리자가 더한 노출은 그대로 둔다).
import { eq, sql } from "drizzle-orm"

import type { Db } from "../index"
import * as schema from "../schema"
import { CONTENT } from "./content"
import { INDUSTRIES } from "./content/industries"
import type { ContentSeed, ResourceRef, StockSeed } from "./content/types"

export type ContentSeedResult = {
  resources: number
  skippedReviewed: number
  stocks: number
  exposures: number
}

export function productionShare(amount: number, worldTotal: number): number {
  return Math.round((amount / worldTotal) * 1000) / 10
}

const stockKey = (s: Pick<StockSeed, "market" | "ticker">) =>
  `${s.market}:${s.ticker}`

export function collectStocks(contents: readonly ContentSeed[]): StockSeed[] {
  const stocks = new Map<string, StockSeed>()
  for (const c of contents) {
    for (const { stock } of c.exposures) {
      const key = stockKey(stock)
      const seen = stocks.get(key)
      if (
        seen &&
        (seen.name !== stock.name || seen.productType !== stock.productType)
      ) {
        throw new Error(`stock ${key} is declared twice with different fields`)
      }
      stocks.set(key, stock)
    }
  }
  return [...stocks.values()]
}

const resourceWhere = (ref: ResourceRef) =>
  ref.symbol !== undefined
    ? eq(schema.resources.symbol, ref.symbol)
    : eq(schema.resources.slug, ref.slug)

const resourceLabel = (ref: ResourceRef) =>
  ref.symbol !== undefined ? `symbol ${ref.symbol}` : `slug ${ref.slug}`

export async function seedContent(
  db: Db,
  contents: readonly ContentSeed[] = CONTENT
): Promise<ContentSeedResult> {
  return db.transaction(async (tx) => {
    await tx
      .insert(schema.industries)
      .values(
        INDUSTRIES.map((i) => ({
          slug: i.slug,
          nameKo: i.nameKo,
          description: "description" in i ? i.description : null,
        }))
      )
      .onConflictDoNothing({ target: schema.industries.slug })
    const industries = await tx
      .select({ id: schema.industries.id, slug: schema.industries.slug })
      .from(schema.industries)
    const industryId = new Map(industries.map((i) => [i.slug, i.id]))

    const stockSeeds = collectStocks(contents)
    if (stockSeeds.length) {
      await tx
        .insert(schema.stocks)
        .values(stockSeeds)
        .onConflictDoNothing({
          target: [schema.stocks.market, schema.stocks.ticker],
        })
    }
    const stocks = await tx
      .select({
        id: schema.stocks.id,
        market: schema.stocks.market,
        ticker: schema.stocks.ticker,
      })
      .from(schema.stocks)
    const stockId = new Map(stocks.map((s) => [stockKey(s), s.id]))

    let skippedReviewed = 0
    let exposureCount = 0
    for (const content of contents) {
      const [resource] = await tx
        .select({
          id: schema.resources.id,
          reviewStatus: schema.resources.reviewStatus,
        })
        .from(schema.resources)
        .where(resourceWhere(content))
      if (!resource)
        throw new Error(`no resource for ${resourceLabel(content)}`)

      if (resource.reviewStatus === "draft") {
        await writeStudyContent(tx, resource.id, content, industryId)
      } else {
        skippedReviewed++
      }

      const rows = content.exposures.map((e) => {
        const id = stockId.get(stockKey(e.stock))
        if (id === undefined)
          throw new Error(`unknown stock ${stockKey(e.stock)}`)
        return {
          resourceId: resource.id,
          stockId: id,
          relation: e.relation,
          intensity: e.intensity,
          rationale: e.rationale,
        }
      })
      exposureCount += rows.length

      if (rows.length) {
        await tx
          .insert(schema.exposures)
          .values(rows)
          .onConflictDoUpdate({
            target: [
              schema.exposures.resourceId,
              schema.exposures.stockId,
              schema.exposures.relation,
            ],
            set: {
              intensity: sql`excluded.intensity`,
              rationale: sql`excluded.rationale`,
              updatedAt: sql`now()`,
            },
            setWhere: eq(schema.exposures.reviewStatus, "draft"),
          })
      }
    }

    return {
      resources: contents.length,
      skippedReviewed,
      stocks: stockSeeds.length,
      exposures: exposureCount,
    }
  })
}

async function writeStudyContent(
  tx: Db,
  resourceId: number,
  content: ContentSeed,
  industryId: Map<string, number>
) {
  await tx
    .update(schema.resources)
    .set({
      summary: content.summary,
      priceDrivers: content.priceDrivers.join("\n"),
    })
    .where(eq(schema.resources.id, resourceId))

  // 생산국과 용도 비중은 자원 단위로 통째로 바꾼다 — 기준 연도가 바뀌어도 옛 행이 남지 않게.
  await tx
    .delete(schema.productions)
    .where(eq(schema.productions.resourceId, resourceId))
  const { production } = content
  await tx.insert(schema.productions).values(
    production.countries.map(([countryCode, amount]) => ({
      resourceId,
      countryCode,
      share: productionShare(amount, production.worldTotal),
      year: production.year,
    }))
  )

  await tx.delete(schema.usages).where(eq(schema.usages.resourceId, resourceId))
  const usageRows = Object.entries(content.usage.shares).map(
    ([slug, share]) => {
      const id = industryId.get(slug)
      if (id === undefined) throw new Error(`unknown industry ${slug}`)
      return {
        resourceId,
        industryId: id,
        share: share!,
        year: content.usage.year,
      }
    }
  )
  if (usageRows.length) await tx.insert(schema.usages).values(usageRows)
}
