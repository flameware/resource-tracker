import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it, vi } from "vitest"

import * as schema from "@/db/schema"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"
import { applyPrices } from "@/db/prices/apply-prices"
import { IDLE } from "@/lib/admin/form-state"
import { upsertAdmin } from "@/lib/auth/admin-account"
import { createAuth, type Auth } from "@/lib/auth/server"

const state = vi.hoisted(() => ({
  db: undefined as unknown,
  auth: undefined as unknown,
  headers: new Headers(),
  revalidatePath: vi.fn(),
}))
vi.mock("next/cache", () => ({ revalidatePath: state.revalidatePath }))
vi.mock("next/headers", () => ({ headers: async () => state.headers }))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => state.db,
}))
vi.mock("@/lib/auth/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/server")>()),
  getAuth: () => state.auth,
}))

const { confirmHeldPriceAction, saveManualPriceAction } =
  await import("./actions")

let db: TestDb
let terbium: number
let copper: number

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
    })
    .from(schema.prices)
    .where(eq(schema.prices.resourceId, id))
    .orderBy(asc(schema.prices.month))
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

async function redirectTarget(run: Promise<unknown>): Promise<string> {
  try {
    await run
  } catch (error) {
    const digest = (error as { digest?: string }).digest ?? ""
    if (digest.startsWith("NEXT_REDIRECT")) return digest.split(";")[2] ?? ""
    throw error
  }
  return "<no redirect>"
}

async function signIn(auth: Auth) {
  const signedIn = await auth.api.signInEmail({
    body: { email: "admin@example.com", password: "admin-password" },
    returnHeaders: true,
  })
  const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""
  state.headers = new Headers({ cookie })
}

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  await upsertAdmin(db, {
    email: "admin@example.com",
    password: "admin-password",
  })
  state.db = db
  state.auth = createAuth(db)
  state.headers = new Headers()
  state.revalidatePath.mockClear()
  terbium = await resourceId("Tb")
  copper = await resourceId("Cu")
  await applyPrices(
    [
      { resourceId: copper, month: "2026-10-01", value: 12000 },
      { resourceId: copper, month: "2026-11-01", value: 30000 },
    ],
    { source: "pink_sheet", holdLargeMoves: true },
    db
  )
})

const LITHIUM_NOVEMBER = () => ({
  resourceId: String(terbium),
  month: "2026-11",
  value: "9800",
  source: "Shanghai Metals Market 산화테르븀 시세",
})

describe("로그인하지 않은 쓰기", () => {
  it("수동 입력은 로그인 페이지로 보내고 저장하지 않는다", async () => {
    expect(
      await redirectTarget(
        saveManualPriceAction(IDLE, form(LITHIUM_NOVEMBER()))
      )
    ).toBe("/login")
    expect(await stored(terbium)).toEqual([])
    expect(state.revalidatePath).not.toHaveBeenCalled()
  })

  it("보류 확정은 로그인 페이지로 보내고 확정하지 않는다", async () => {
    const data = form({ resourceId: String(copper), month: "2026-11-01" })
    expect(await redirectTarget(confirmHeldPriceAction(IDLE, data))).toBe(
      "/login"
    )
    expect((await stored(copper))[1]).toMatchObject({ status: "held" })
    expect(state.revalidatePath).not.toHaveBeenCalled()
  })
})

describe("saveManualPriceAction", () => {
  beforeEach(async () => signIn(state.auth as Auth))

  it("저장하고 홈과 그 자원 상세를 다시 생성한다", async () => {
    const result = await saveManualPriceAction(IDLE, form(LITHIUM_NOVEMBER()))

    expect(result).toMatchObject({ status: "ok" })
    expect(await stored(terbium)).toEqual([
      {
        month: "2026-11-01",
        value: 9800,
        status: "confirmed",
        inputMethod: "manual",
      },
    ])
    expect(state.revalidatePath.mock.calls).toEqual([
      ["/"],
      ["/resources/terbium"],
      ["/admin/prices", "layout"],
    ])
  })

  it("같은 연월에 값이 있으면 확인을 받고, 확인하면 덮어쓴다", async () => {
    await saveManualPriceAction(IDLE, form(LITHIUM_NOVEMBER()))
    state.revalidatePath.mockClear()
    const again = { ...LITHIUM_NOVEMBER(), value: "10100" }

    const asked = await saveManualPriceAction(IDLE, form(again))
    expect(asked).toMatchObject({ status: "confirm" })
    expect(asked.status === "confirm" && asked.message).toContain(
      "$9,800 (수동·확정"
    )
    expect(state.revalidatePath).not.toHaveBeenCalled()

    const saved = await saveManualPriceAction(
      asked,
      form({ ...again, overwrite: "1" })
    )
    expect(saved).toMatchObject({ status: "ok" })
    expect((await stored(terbium))[0]).toMatchObject({ value: 10100 })
  })

  it("B등급이 아닌 자원은 저장하지 않는다", async () => {
    const result = await saveManualPriceAction(
      IDLE,
      form({ ...LITHIUM_NOVEMBER(), resourceId: String(copper) })
    )

    expect(result).toMatchObject({ status: "error" })
    expect(await stored(copper)).toHaveLength(2)
    expect(state.revalidatePath).not.toHaveBeenCalled()
  })

  it("출처가 비면 저장하지 않는다", async () => {
    const result = await saveManualPriceAction(
      IDLE,
      form({ ...LITHIUM_NOVEMBER(), source: "  " })
    )

    expect(result).toMatchObject({ status: "error" })
    expect(await stored(terbium)).toEqual([])
  })

  it.each([
    ["0", "value"],
    ["abc", "value"],
  ])("값 %s는 거부한다", async (value) => {
    const result = await saveManualPriceAction(
      IDLE,
      form({ ...LITHIUM_NOVEMBER(), value })
    )
    expect(result).toMatchObject({ status: "error" })
  })

  it("연월 형식이 틀리면 거부한다", async () => {
    const result = await saveManualPriceAction(
      IDLE,
      form({ ...LITHIUM_NOVEMBER(), month: "2026-13" })
    )
    expect(result).toMatchObject({ status: "error" })
  })
})

describe("confirmHeldPriceAction", () => {
  beforeEach(async () => signIn(state.auth as Auth))

  it("그대로 확정하고 홈과 그 자원 상세를 다시 생성한다", async () => {
    const result = await confirmHeldPriceAction(
      IDLE,
      form({ resourceId: String(copper), month: "2026-11-01" })
    )

    expect(result).toMatchObject({ status: "ok" })
    expect((await stored(copper))[1]).toEqual({
      month: "2026-11-01",
      value: 30000,
      status: "confirmed",
      inputMethod: "auto",
    })
    expect(state.revalidatePath.mock.calls).toEqual([
      ["/"],
      ["/resources/copper"],
      ["/admin/prices", "layout"],
    ])
  })

  it("값을 고쳐 확정한다", async () => {
    const result = await confirmHeldPriceAction(
      IDLE,
      form({ resourceId: String(copper), month: "2026-11-01", value: "13000" })
    )

    expect(result).toMatchObject({ status: "ok" })
    expect((await stored(copper))[1]).toEqual({
      month: "2026-11-01",
      value: 13000,
      status: "confirmed",
      inputMethod: "manual",
    })
  })
})
