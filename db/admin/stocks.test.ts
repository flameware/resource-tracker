import { beforeEach, describe, expect, it } from "vitest"

import { resources } from "@/db/schema"
import { createTestDb, type TestDb } from "@/db/test-db"

import { addExposure, deleteExposure } from "./exposures"
import {
  createStock,
  deleteStock,
  listStocks,
  updateStock,
  type StockInput,
} from "./stocks"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
})

const ALBEMARLE: StockInput = {
  market: "US",
  ticker: "alb",
  name: "Albemarle",
  productType: "stock",
}

async function stockId(ticker: string) {
  const stock = (await listStocks(db)).find((s) => s.ticker === ticker)
  if (!stock) throw new Error(`no stock ${ticker}`)
  return stock.id
}

async function addLithium() {
  const [{ id }] = await db
    .insert(resources)
    .values({
      slug: "lithium",
      kind: "non_element",
      nameKo: "리튬",
      nameEn: "Lithium",
    })
    .returning({ id: resources.id })
  return id
}

describe("createStock", () => {
  it("티커를 다듬어 저장하고 종목 목록과 그 종목 상세를 다시 생성한다. 아직 노출이 없어 다시 생성할 자원은 없다", async () => {
    const result = await createStock({ ...ALBEMARLE, ticker: " alb " }, db)

    expect(result).toEqual({
      ok: true,
      revalidate: ["/search-index", "/stocks", "/stocks/us/ALB"],
    })
    expect(await listStocks(db)).toMatchObject([
      { market: "US", ticker: "ALB", name: "Albemarle", exposureCount: 0 },
    ])
  })

  it("같은 시장에 같은 티커가 있으면 거부한다", async () => {
    await createStock(ALBEMARLE, db)

    const result = await createStock({ ...ALBEMARLE, name: "다른 이름" }, db)

    expect(result).toEqual({
      ok: false,
      error: "US 시장에 티커 ALB 종목이 이미 있습니다.",
    })
  })

  it("다른 시장이면 같은 티커를 허용한다", async () => {
    await createStock(ALBEMARLE, db)

    const result = await createStock({ ...ALBEMARLE, market: "KR" }, db)

    expect(result.ok).toBe(true)
  })

  it("티커나 이름이 비면 거부한다", async () => {
    expect(await createStock({ ...ALBEMARLE, ticker: " " }, db)).toEqual({
      ok: false,
      error: "티커와 이름을 입력하세요.",
    })
    expect(await createStock({ ...ALBEMARLE, name: "" }, db)).toEqual({
      ok: false,
      error: "티커와 이름을 입력하세요.",
    })
  })
})

describe("updateStock", () => {
  it("고치면 이 종목이 붙은 자원 상세와 종목 목록, 고치기 전후의 종목 상세를 다시 생성하게 한다", async () => {
    const lithium = await addLithium()
    await createStock(ALBEMARLE, db)
    const id = await stockId("ALB")
    await addExposure(
      {
        resourceId: lithium,
        stockId: id,
        relation: "producer",
        intensity: "high",
        rationale: "세계 최대 리튬 생산자",
      },
      db
    )

    const result = await updateStock(
      id,
      { ...ALBEMARLE, ticker: "ALB2", name: "앨버말" },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: [
        "/",
        "/resources/lithium",
        "/search-index",
        "/stocks",
        "/stocks/us/ALB",
        "/stocks/us/ALB2",
      ],
    })
    expect(await listStocks(db)).toMatchObject([{ name: "앨버말" }])
  })

  it("다른 종목과 (시장, 티커)가 겹치게 고치면 거부한다", async () => {
    await createStock(ALBEMARLE, db)
    await createStock({ ...ALBEMARLE, ticker: "SQM", name: "SQM" }, db)

    const result = await updateStock(
      await stockId("SQM"),
      { ...ALBEMARLE, name: "SQM" },
      db
    )

    expect(result.ok).toBe(false)
  })
})

describe("deleteStock", () => {
  it("노출이 남아 있으면 거부한다", async () => {
    const lithium = await addLithium()
    await createStock(ALBEMARLE, db)
    const id = await stockId("ALB")
    const key = {
      resourceId: lithium,
      stockId: id,
      relation: "producer",
    } as const
    await addExposure(
      { ...key, intensity: "high", rationale: "세계 최대 리튬 생산자" },
      db
    )

    expect(await deleteStock(id, db)).toEqual({
      ok: false,
      error: "노출 1건이 남아 있습니다. 노출을 먼저 지우세요.",
    })
    expect(await listStocks(db)).toHaveLength(1)

    await deleteExposure(key, db)
    expect(await deleteStock(id, db)).toEqual({
      ok: true,
      revalidate: ["/search-index", "/stocks", "/stocks/us/ALB"],
    })
    expect(await listStocks(db)).toEqual([])
  })
})
