import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { applyPrices } from "./apply-prices"

let db: TestDb
let copper: number
let gold: number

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

const BACKFILL = { source: "pink_sheet", holdLargeMoves: false } as const
const DAILY = { source: "pink_sheet", holdLargeMoves: true } as const

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  copper = await resourceId("Cu")
  gold = await resourceId("Au")
})

describe("applyPrices", () => {
  it("새 연월은 자동 입력·확정으로 넣는다", async () => {
    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 14508 },
        { resourceId: copper, month: "2026-11-01", value: 13109 },
        { resourceId: gold, month: "2026-11-01", value: 3821 },
      ],
      BACKFILL,
      db
    )

    expect(result).toMatchObject({ inserted: 3, revised: 0, held: 0 })
    expect(await stored(copper)).toEqual([
      {
        month: "2026-10-01",
        value: 14508,
        status: "confirmed",
        inputMethod: "auto",
        source: "pink_sheet",
      },
      {
        month: "2026-11-01",
        value: 13109,
        status: "confirmed",
        inputMethod: "auto",
        source: "pink_sheet",
      },
    ])
  })

  it("빈 값은 보류로 넣는다", async () => {
    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: null }],
      BACKFILL,
      db
    )

    expect(result).toMatchObject({ inserted: 1, revised: 0, held: 1 })
    expect(await stored(copper)).toMatchObject([
      { month: "2026-11-01", value: null, status: "held" },
    ])
  })

  it("규칙을 켜면 전월 대비 50% 넘게 움직인 새 값을 보류한다", async () => {
    await applyPrices(
      [{ resourceId: copper, month: "2026-09-01", value: 100 }],
      DAILY,
      db
    )

    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 150 },
        { resourceId: copper, month: "2026-11-01", value: 74 },
        { resourceId: copper, month: "2026-12-01", value: 30 },
      ],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 3, revised: 0, held: 2 })
    expect(
      (await stored(copper)).map((p) => [p.month, p.value, p.status])
    ).toEqual([
      ["2026-09-01", 100, "confirmed"],
      ["2026-10-01", 150, "confirmed"],
      ["2026-11-01", 74, "held"],
      ["2026-12-01", 30, "held"],
    ])
  })

  it("50% 규칙은 빈 달을 건너뛰고 그 앞의 값과 비교한다", async () => {
    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-09-01", value: 100 },
        { resourceId: copper, month: "2026-10-01", value: null },
        { resourceId: copper, month: "2026-11-01", value: 200 },
      ],
      DAILY,
      db
    )

    expect(result.held).toBe(2)
    expect((await stored(copper)).map((p) => p.status)).toEqual([
      "confirmed",
      "held",
      "held",
    ])
  })

  it("규칙을 끄면 급변한 값도 확정으로 넣는다", async () => {
    const result = await applyPrices(
      [
        { resourceId: copper, month: "2023-11-01", value: 347.5 },
        { resourceId: copper, month: "2023-12-01", value: 152.5 },
      ],
      BACKFILL,
      db
    )

    expect(result).toMatchObject({ inserted: 2, revised: 0, held: 0 })
  })

  it("이미 있는 자동 값이 바뀌면 덮어쓰고, 같으면 그대로 둔다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 14508 },
        { resourceId: copper, month: "2026-11-01", value: 13109 },
      ],
      BACKFILL,
      db
    )

    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 14508 },
        { resourceId: copper, month: "2026-11-01", value: 13200.5 },
      ],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 1, held: 0 })
    expect((await stored(copper)).map((p) => [p.value, p.status])).toEqual([
      [14508, "confirmed"],
      [13200.5, "confirmed"],
    ])
  })

  it("빈 자동 값이 채워지면 새 값처럼 다시 판정한다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: copper, month: "2026-11-01", value: null },
      ],
      DAILY,
      db
    )

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 105 }],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 1, held: 0 })
    expect((await stored(copper))[1]).toMatchObject({
      value: 105,
      status: "confirmed",
    })
  })

  it("규칙을 켜면 전월 대비 50% 넘게 고쳐진 자동 값을 보류한다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: copper, month: "2026-11-01", value: 105 },
      ],
      DAILY,
      db
    )

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 210 }],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 1, held: 1 })
    expect((await stored(copper))[1]).toMatchObject({
      value: 210,
      status: "held",
    })
  })

  it("보류된 자동 값은 고쳐진 값이 검증을 통과해도 보류로 둔다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: copper, month: "2026-11-01", value: 300 },
      ],
      DAILY,
      db
    )

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 110 }],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 1, held: 1 })
    expect((await stored(copper))[1]).toMatchObject({
      value: 110,
      status: "held",
    })
  })

  it("규칙을 끄면 크게 고쳐진 자동 값도 이전 상태를 유지한다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: copper, month: "2026-11-01", value: 105 },
      ],
      BACKFILL,
      db
    )

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 210 }],
      BACKFILL,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 1, held: 0 })
    expect((await stored(copper))[1]).toMatchObject({
      value: 210,
      status: "confirmed",
    })
  })

  it("수동 값은 건드리지 않는다", async () => {
    await db.insert(schema.prices).values({
      resourceId: copper,
      month: "2026-11-01",
      value: 13000,
      source: "admin",
      inputMethod: "manual",
      status: "confirmed",
    })

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 13109 }],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 0, revised: 0, held: 0 })
    expect(await stored(copper)).toEqual([
      {
        month: "2026-11-01",
        value: 13000,
        status: "confirmed",
        inputMethod: "manual",
        source: "admin",
      },
    ])
  })

  it("값을 넣거나 고친 자원만 바뀐 자원으로 알린다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 14508 },
        { resourceId: gold, month: "2026-10-01", value: 4105 },
      ],
      BACKFILL,
      db
    )
    const silver = await resourceId("Ag")

    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 14508 },
        { resourceId: copper, month: "2026-11-01", value: 13109 },
        { resourceId: gold, month: "2026-10-01", value: 4105 },
        { resourceId: silver, month: "2026-10-01", value: 57 },
      ],
      DAILY,
      db
    )

    expect(result.changedResourceIds.sort()).toEqual([copper, silver].sort())
  })

  it("보류로만 들어가거나 고쳐진 자원은 바뀐 자원으로 알리지 않는다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: gold, month: "2026-10-01", value: 100 },
        { resourceId: gold, month: "2026-11-01", value: 300 },
      ],
      DAILY,
      db
    )

    const result = await applyPrices(
      [
        { resourceId: copper, month: "2026-11-01", value: null },
        { resourceId: gold, month: "2026-11-01", value: 310 },
      ],
      DAILY,
      db
    )

    expect(result).toMatchObject({ inserted: 1, revised: 1, held: 2 })
    expect(result.changedResourceIds).toEqual([])
  })

  it("확정 값이 보류로 바뀌면 바뀐 자원으로 알린다", async () => {
    await applyPrices(
      [
        { resourceId: copper, month: "2026-10-01", value: 100 },
        { resourceId: copper, month: "2026-11-01", value: 105 },
      ],
      DAILY,
      db
    )

    const result = await applyPrices(
      [{ resourceId: copper, month: "2026-11-01", value: 210 }],
      DAILY,
      db
    )

    expect(result.changedResourceIds).toEqual([copper])
  })

  it("같은 입력을 두 번 적용하면 두 번째는 아무것도 바꾸지 않는다", async () => {
    const batch = [
      { resourceId: copper, month: "2026-10-01", value: 14508 },
      { resourceId: copper, month: "2026-11-01", value: null },
      { resourceId: gold, month: "2026-11-01", value: 3821 },
    ]
    await applyPrices(batch, BACKFILL, db)

    expect(await applyPrices(batch, BACKFILL, db)).toMatchObject({
      inserted: 0,
      revised: 0,
      held: 0,
    })
  })
})
