import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { applyPrices } from "../prices/apply-prices"
import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { seedNonElements } from "../seed/seed-non-elements"
import { createTestDb, type TestDb } from "../test-db"
import {
  confirmHeldPrice,
  listHeldPrices,
  listManualPriceResources,
  saveManualPrice,
} from "./prices"

let db: TestDb
let terbium: number

async function resourceId(symbol: string): Promise<number> {
  const [row] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, symbol))
  return row!.id
}

async function stored(id: number) {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
      status: schema.prices.status,
      inputMethod: schema.prices.inputMethod,
      source: schema.prices.source,
    })
    .from(schema.prices)
    .where(eq(schema.prices.resourceId, id))
    .orderBy(asc(schema.prices.month))
}

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  terbium = await resourceId("Tb")
})

describe("saveManualPrice", () => {
  it("새 연월을 수동 입력·확정으로 저장하고 자원 slug를 돌려준다", async () => {
    const result = await saveManualPrice(
      {
        resourceId: terbium,
        month: "2026-11-01",
        value: 9800,
        source: "Shanghai Metals Market 산화테르븀 시세",
      },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: ["/", "/resources/terbium"],
    })
    expect(await stored(terbium)).toEqual([
      {
        month: "2026-11-01",
        value: 9800,
        status: "confirmed",
        inputMethod: "manual",
        source: "Shanghai Metals Market 산화테르븀 시세",
      },
    ])
  })

  it("같은 연월에 값이 있으면 덮어쓰지 않고 기존 값을 알린다", async () => {
    await applyPrices(
      [{ resourceId: terbium, month: "2026-11-01", value: 13109 }],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )

    const result = await saveManualPrice(
      { resourceId: terbium, month: "2026-11-01", value: 13000, source: "LME" },
      db
    )

    expect(result).toMatchObject({
      ok: false,
      existing: {
        value: 13109,
        status: "confirmed",
        inputMethod: "auto",
        source: "pink_sheet",
      },
    })
    expect(await stored(terbium)).toMatchObject([
      { value: 13109, inputMethod: "auto" },
    ])
  })

  it("덮어쓰기를 확인하면 자동 값도 수동 값이 된다", async () => {
    await applyPrices(
      [{ resourceId: terbium, month: "2026-11-01", value: null }],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )

    const result = await saveManualPrice(
      {
        resourceId: terbium,
        month: "2026-11-01",
        value: 13000,
        source: "LME",
        overwrite: true,
      },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: ["/", "/resources/terbium"],
    })
    expect(await stored(terbium)).toEqual([
      {
        month: "2026-11-01",
        value: 13000,
        status: "confirmed",
        inputMethod: "manual",
        source: "LME",
      },
    ])
  })

  it("B등급이 아닌 자원은 저장하지 않는다", async () => {
    const copper = await resourceId("Cu")
    expect(
      await saveManualPrice(
        {
          resourceId: copper,
          month: "2026-11-01",
          value: 13000,
          source: "LME",
        },
        db
      )
    ).toMatchObject({ ok: false })
    expect(await stored(copper)).toEqual([])
  })

  it("없는 자원이면 저장하지 않는다", async () => {
    expect(
      await saveManualPrice(
        { resourceId: 99999, month: "2026-11-01", value: 1, source: "x" },
        db
      )
    ).toMatchObject({ ok: false })
  })
})

describe("수집기는 수동 입력한 달을 건드리지 않는다", () => {
  it("일일 수집의 다른 값도 수동 값을 바꾸지 않는다", async () => {
    await applyPrices(
      [{ resourceId: terbium, month: "2026-11-01", value: 13109 }],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )
    await saveManualPrice(
      {
        resourceId: terbium,
        month: "2026-11-01",
        value: 13000,
        source: "LME",
        overwrite: true,
      },
      db
    )

    const result = await applyPrices(
      [{ resourceId: terbium, month: "2026-11-01", value: 25000 }],
      { source: "pink_sheet", holdLargeMoves: true },
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 0, held: 0 })
    expect(result.changedResourceIds).toEqual([])
    expect(await stored(terbium)).toEqual([
      {
        month: "2026-11-01",
        value: 13000,
        status: "confirmed",
        inputMethod: "manual",
        source: "LME",
      },
    ])
  })
})

describe("보류 가격", () => {
  let copper: number

  beforeEach(async () => {
    copper = await resourceId("Cu")
    await applyPrices(
      [
        { resourceId: copper, month: "2026-09-01", value: 10000 },
        { resourceId: copper, month: "2026-10-01", value: 12000 },
      ],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )
    await applyPrices(
      [
        { resourceId: copper, month: "2026-11-01", value: 30000 },
        { resourceId: copper, month: "2026-12-01", value: null },
      ],
      { source: "pink_sheet", holdLargeMoves: true },
      db
    )
  })

  it("보류 가격을 전월(그 앞 가장 가까운 확정 값)과 변동률과 함께 보여 준다", async () => {
    expect(await listHeldPrices(db)).toEqual([
      {
        resourceId: copper,
        slug: "copper",
        nameKo: "구리",
        month: "2026-11-01",
        value: 30000,
        previousValue: 12000,
        changeRate: 1.5,
        source: "pink_sheet",
      },
      {
        resourceId: copper,
        slug: "copper",
        nameKo: "구리",
        month: "2026-12-01",
        value: null,
        previousValue: 12000,
        changeRate: null,
        source: "pink_sheet",
      },
    ])
  })

  it("그대로 확정하면 자동 값으로 남는다", async () => {
    const result = await confirmHeldPrice(
      { resourceId: copper, month: "2026-11-01" },
      db
    )

    expect(result).toEqual({ ok: true, revalidate: ["/", "/resources/copper"] })
    expect((await stored(copper))[2]).toEqual({
      month: "2026-11-01",
      value: 30000,
      status: "confirmed",
      inputMethod: "auto",
      source: "pink_sheet",
    })
    expect(await listHeldPrices(db)).toHaveLength(1)
  })

  it("비원소 자원의 보류 가격을 확정하면 비원소 탭도 다시 생성한다", async () => {
    await seedNonElements(db)
    const [wheat] = await db
      .select({ id: schema.resources.id })
      .from(schema.resources)
      .where(eq(schema.resources.slug, "wheat"))
    await applyPrices(
      [{ resourceId: wheat!.id, month: "2026-10-01", value: 200 }],
      { source: "pink_sheet", holdLargeMoves: false },
      db
    )
    await applyPrices(
      [{ resourceId: wheat!.id, month: "2026-11-01", value: 400 }],
      { source: "pink_sheet", holdLargeMoves: true },
      db
    )

    const result = await confirmHeldPrice(
      { resourceId: wheat!.id, month: "2026-11-01" },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: ["/", "/non-elements", "/resources/wheat"],
    })
  })

  it("값을 고쳐 확정하면 수동 값이 되어 수집기가 되돌리지 않는다", async () => {
    const result = await confirmHeldPrice(
      { resourceId: copper, month: "2026-11-01", value: 13000 },
      db
    )
    expect(result).toEqual({ ok: true, revalidate: ["/", "/resources/copper"] })

    await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 30000 }],
      { source: "pink_sheet", holdLargeMoves: true },
      db
    )
    expect((await stored(copper))[2]).toEqual({
      month: "2026-11-01",
      value: 13000,
      status: "confirmed",
      inputMethod: "manual",
      source: "pink_sheet",
    })
  })

  it("빈 값은 값을 넣어야 확정한다", async () => {
    expect(
      await confirmHeldPrice({ resourceId: copper, month: "2026-12-01" }, db)
    ).toEqual({ ok: false, error: "빈 값은 값을 넣어야 확정합니다." })
    expect((await stored(copper))[3]).toMatchObject({ status: "held" })
  })

  it("보류가 아닌 달은 확정하지 않는다", async () => {
    expect(
      await confirmHeldPrice(
        { resourceId: copper, month: "2026-10-01", value: 1 },
        db
      )
    ).toEqual({ ok: false, error: "이미 확정됐거나 없는 값입니다." })
    expect((await stored(copper))[1]).toMatchObject({ value: 12000 })
  })
})

describe("listManualPriceResources", () => {
  it("B등급 자원만 이름순으로 거래 단위와 함께 돌려준다", async () => {
    const resources = await listManualPriceResources(db)

    expect(resources.length).toBeGreaterThan(0)
    expect(resources.every((r) => r.grade === "B")).toBe(true)
    expect(resources.find((r) => r.slug === "terbium")).toEqual({
      id: expect.any(Number),
      slug: "terbium",
      nameKo: "테르븀",
      grade: "B",
      tradeUnit: "kg",
    })
  })
})
