import { and, asc, count, eq, notExists, sql } from "drizzle-orm"

import { getDb, type Db } from "../index"
import {
  exposures,
  resources,
  stocks,
  type Market,
  type ProductType,
} from "../schema"
import {
  isUniqueViolation,
  rejected,
  resourcePaths,
  stockPaths,
  type MutationResult,
} from "./mutation-result"

export type StockInput = {
  market: Market
  ticker: string
  name: string
  productType: ProductType
}

export type AdminStock = StockInput & { id: number; exposureCount: number }

export async function listStocks(db: Db = getDb()): Promise<AdminStock[]> {
  return db
    .select({
      id: stocks.id,
      market: stocks.market,
      ticker: stocks.ticker,
      name: stocks.name,
      productType: stocks.productType,
      exposureCount: sql<number>`cast(count(${exposures.stockId}) as int)`,
    })
    .from(stocks)
    .leftJoin(exposures, eq(exposures.stockId, stocks.id))
    .groupBy(stocks.id)
    .orderBy(asc(stocks.market), asc(stocks.name), asc(stocks.ticker))
}

export async function createStock(
  input: StockInput,
  db: Db = getDb()
): Promise<MutationResult> {
  const values = normalize(input)
  if (!values) return rejected(BLANK)
  try {
    await db.insert(stocks).values(values)
  } catch (error) {
    if (isUniqueViolation(error, "stocks_market_ticker"))
      return rejected(duplicate(values))
    throw error
  }
  // 상세는 첫 요청 때 만들어지는데, 그 전에 열어 본 404가 남아 있을 수 있다.
  return { ok: true, revalidate: stockPaths([values]) }
}

export async function updateStock(
  id: number,
  input: StockInput,
  db: Db = getDb()
): Promise<MutationResult> {
  const values = normalize(input)
  if (!values) return rejected(BLANK)
  const [before] = await db
    .select({ market: stocks.market, ticker: stocks.ticker })
    .from(stocks)
    .where(eq(stocks.id, id))
  if (!before) return rejected(NOT_FOUND)
  try {
    const updated = await db
      .update(stocks)
      .set(values)
      .where(eq(stocks.id, id))
      .returning({ id: stocks.id })
    if (updated.length === 0) return rejected(NOT_FOUND)
  } catch (error) {
    if (isUniqueViolation(error, "stocks_market_ticker"))
      return rejected(duplicate(values))
    throw error
  }

  const linked = await db
    .selectDistinct({ slug: resources.slug })
    .from(exposures)
    .innerJoin(resources, eq(resources.id, exposures.resourceId))
    .where(eq(exposures.stockId, id))
  return {
    ok: true,
    revalidate: [
      ...resourcePaths(linked.map((r) => r.slug)),
      ...stockPaths([before, values]),
    ],
  }
}

// 스키마는 cascade지만 근거 메모를 단 노출이 말없이 사라지지 않게 노출이 남은 종목은 지우지 않는다.
// 확인과 삭제를 한 문장으로 해서 그 사이에 붙은 노출을 놓치지 않는다.
export async function deleteStock(
  id: number,
  db: Db = getDb()
): Promise<MutationResult> {
  const deleted = await db
    .delete(stocks)
    .where(
      and(
        eq(stocks.id, id),
        notExists(
          db
            .select({ one: sql`1` })
            .from(exposures)
            .where(eq(exposures.stockId, id))
        )
      )
    )
    .returning({ market: stocks.market, ticker: stocks.ticker })
  if (deleted.length > 0) return { ok: true, revalidate: stockPaths(deleted) }

  const [{ remaining }] = await db
    .select({ remaining: count() })
    .from(exposures)
    .where(eq(exposures.stockId, id))
  if (remaining === 0) return rejected(NOT_FOUND)
  return rejected(`노출 ${remaining}건이 남아 있습니다. 노출을 먼저 지우세요.`)
}

const BLANK = "티커와 이름을 입력하세요."
const NOT_FOUND = "종목을 찾지 못했습니다. 화면을 새로 고치세요."

function normalize(input: StockInput): StockInput | null {
  const ticker = input.ticker.trim().toUpperCase()
  const name = input.name.trim()
  if (!ticker || !name) return null
  return { ...input, ticker, name }
}

function duplicate({ market, ticker }: StockInput) {
  return `${market} 시장에 티커 ${ticker} 종목이 이미 있습니다.`
}
