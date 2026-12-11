import { beforeEach, describe, expect, it, vi } from "vitest"

import { upsertAdmin } from "@/lib/auth/admin-account"
import { createAuth, type Auth } from "@/lib/auth/server"
import { resources } from "@/db/schema"
import { createTestDb, type TestDb } from "@/db/test-db"
import { listExposures } from "@/db/admin/exposures"
import { listIndustries } from "@/db/admin/industries"
import { listStocks } from "@/db/admin/stocks"
import { industries } from "@/db/schema"

const state = vi.hoisted(() => ({
  db: undefined as unknown,
  auth: undefined as unknown,
  headers: new Headers(),
}))
const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))

vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("next/headers", () => ({ headers: async () => state.headers }))
vi.mock("@/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db")>()),
  getDb: () => state.db,
}))
vi.mock("@/lib/auth/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/server")>()),
  getAuth: () => state.auth,
}))

const actions = await import("./actions")

let db: TestDb
let lithium: number

function form(fields: Record<string, string | number>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields))
    data.set(key, String(value))
  return data
}

/** `redirect()`가 던지는 에러의 digest에서 목적지를 꺼낸다. */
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

async function signIn() {
  const auth = state.auth as Auth
  const signedIn = await auth.api.signInEmail({
    body: { email: "admin@example.com", password: "admin-password" },
    returnHeaders: true,
  })
  const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""
  state.headers = new Headers({ cookie })
}

beforeEach(async () => {
  db = await createTestDb()
  state.db = db
  state.auth = createAuth(db)
  state.headers = new Headers()
  revalidatePath.mockReset()
  await upsertAdmin(db, {
    email: "admin@example.com",
    password: "admin-password",
  })
  ;[{ id: lithium }] = await db
    .insert(resources)
    .values({
      slug: "lithium",
      kind: "non_element",
      nameKo: "리튬",
      nameEn: "Lithium",
    })
    .returning({ id: resources.id })
})

describe("로그인하지 않은 쓰기", () => {
  it("모든 액션이 로그인 페이지로 보내고 아무것도 쓰지 않는다", async () => {
    const [{ id: battery }] = await db
      .insert(industries)
      .values({ slug: "battery", nameKo: "배터리" })
      .returning({ id: industries.id })
    const stock = form({
      market: "US",
      ticker: "ALB",
      name: "Albemarle",
      productType: "stock",
    })
    const exposure = form({
      resourceId: lithium,
      stockId: 1,
      relation: "producer",
      intensity: "high",
      rationale: "근거",
      reviewStatus: "reviewed",
    })

    const attempts: [string, Promise<unknown>][] = [
      ["createStock", actions.createStockAction({}, stock)],
      [
        "updateStock",
        actions.updateStockAction(
          {},
          form({
            id: 1,
            market: "US",
            ticker: "X",
            name: "X",
            productType: "etf",
          })
        ),
      ],
      ["deleteStock", actions.deleteStockAction({}, form({ id: 1 }))],
      ["addExposure", actions.addExposureAction({}, exposure)],
      ["updateExposure", actions.updateExposureAction({}, exposure)],
      ["setExposureReview", actions.setExposureReviewAction({}, exposure)],
      ["deleteExposure", actions.deleteExposureAction({}, exposure)],
      [
        "updateIndustry",
        actions.updateIndustryAction(
          {},
          form({ id: battery, nameKo: "바뀜", description: "" })
        ),
      ],
    ]
    for (const [name, attempt] of attempts) {
      expect(await redirectTarget(attempt), name).toBe("/login")
    }

    expect(await listStocks(db)).toEqual([])
    expect(await listIndustries(db)).toMatchObject([{ nameKo: "배터리" }])
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe("로그인한 쓰기", () => {
  beforeEach(signIn)

  it("종목을 추가하고 노출을 붙이면 자원 상세를 다시 생성한다", async () => {
    expect(
      await actions.createStockAction(
        {},
        form({
          market: "US",
          ticker: "alb",
          name: "Albemarle",
          productType: "stock",
        })
      )
    ).toEqual({ ok: true })
    const [stock] = await listStocks(db)

    const result = await actions.addExposureAction(
      {},
      form({
        resourceId: lithium,
        stockId: stock.id,
        relation: "producer",
        intensity: "high",
        rationale: "세계 최대 리튬 생산자",
      })
    )

    expect(result).toEqual({ ok: true })
    expect(await listExposures(lithium, db)).toMatchObject([
      { ticker: "ALB", relation: "producer", reviewStatus: "draft" },
    ])
    expect(revalidatePath).toHaveBeenCalledWith("/resources/lithium")
    expect(revalidatePath).toHaveBeenCalledWith("/")
  })

  it("규칙에 어긋나면 이유를 돌려주고 다시 생성하지 않는다", async () => {
    const result = await actions.addExposureAction(
      {},
      form({
        resourceId: lithium,
        stockId: 1,
        relation: "producer",
        intensity: "high",
        rationale: "   ",
      })
    )

    expect(result).toEqual({ error: "근거 메모를 입력하세요." })
    expect(revalidatePath).not.toHaveBeenCalledWith("/resources/lithium")
  })

  it("값 집합 밖의 입력은 거부한다", async () => {
    const result = await actions.createStockAction(
      {},
      form({
        market: "JP",
        ticker: "7203",
        name: "Toyota",
        productType: "stock",
      })
    )

    expect(result).toEqual({ error: "입력값이 올바르지 않습니다." })
    expect(await listStocks(db)).toEqual([])
  })
})
