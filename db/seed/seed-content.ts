/**
 * A등급 자원의 공부 콘텐츠와 노출(AI 초안)을 적재한다(#24). 여러 번 돌려도 결과가 같다.
 *
 * - 산업은 slug로, 종목은 (시장, 티커)로 upsert한다.
 * - 자원의 요약·가격 요인·생산국·용도 비중은 자원이 초안일 때만 시드대로 바꾼다. 검수 완료된
 *   자원은 건드리지 않는다.
 * - 노출도 초안만 갱신한다. 시드에서 빠진 초안 노출은 지우고, 검수 완료 노출은 그대로 둔다.
 *
 * 원소 자원은 `seedElements`가 먼저 넣어 두어야 한다.
 */
import { and, eq, notInArray, sql } from "drizzle-orm"

import type { Db } from "../index"
import * as schema from "../schema"
import { CONTENT } from "./content"
import { INDUSTRIES } from "./content/industries"
import type { ContentSeed, StockSeed } from "./content/types"

export type ContentSeedResult = {
  resources: number
  skippedReviewed: number
  stocks: number
  exposures: number
}

/** 생산량을 세계 합계 대비 비중(%)으로, 소수 첫째 자리까지. */
export function productionShare(amount: number, worldTotal: number): number {
  return Math.round((amount / worldTotal) * 1000) / 10
}

const stockKey = (s: Pick<StockSeed, "market" | "ticker">) =>
  `${s.market}:${s.ticker}`

/** 여러 파일에 같은 종목이 나오면 하나로 합친다. 같은 키에 다른 이름이 오면 오류다. */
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

export async function seedContent(
  db: Db,
  contents: readonly ContentSeed[] = CONTENT
): Promise<ContentSeedResult> {
  return db.transaction(async (tx) => {
    const industries = await tx
      .insert(schema.industries)
      .values(
        INDUSTRIES.map((i) => ({
          slug: i.slug,
          nameKo: i.nameKo,
          description: "description" in i ? i.description : null,
        }))
      )
      .onConflictDoUpdate({
        target: schema.industries.slug,
        set: {
          nameKo: sql`excluded.name_ko`,
          description: sql`excluded.description`,
        },
      })
      .returning({ id: schema.industries.id, slug: schema.industries.slug })
    const industryId = new Map(industries.map((i) => [i.slug, i.id]))

    const stockSeeds = collectStocks(contents)
    const stocks = stockSeeds.length
      ? await tx
          .insert(schema.stocks)
          .values(stockSeeds)
          .onConflictDoUpdate({
            target: [schema.stocks.market, schema.stocks.ticker],
            set: {
              name: sql`excluded.name`,
              productType: sql`excluded.product_type`,
            },
          })
          .returning({
            id: schema.stocks.id,
            market: schema.stocks.market,
            ticker: schema.stocks.ticker,
          })
      : []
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
        .where(eq(schema.resources.symbol, content.symbol))
      if (!resource) throw new Error(`no resource for symbol ${content.symbol}`)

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

      // 시드에서 빠진 초안 노출은 지운다. (자원, 종목, 관계 유형)이 키다.
      const keep = rows.map((r) => `${r.stockId}:${r.relation}`)
      await tx
        .delete(schema.exposures)
        .where(
          and(
            eq(schema.exposures.resourceId, resource.id),
            eq(schema.exposures.reviewStatus, "draft"),
            keep.length
              ? notInArray(
                  sql`${schema.exposures.stockId} || ':' || ${schema.exposures.relation}`,
                  keep
                )
              : undefined
          )
        )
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
      stocks: stocks.length,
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
