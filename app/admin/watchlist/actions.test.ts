import { beforeEach, describe, expect, it, vi } from "vitest"

import { listWatchlist } from "@/db/admin/watchlist"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"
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

const { setWatchedAction } = await import("./actions")

let db: TestDb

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

const watchedSlugs = async () => (await listWatchlist(db)).map((r) => r.slug)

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
})

describe("로그인하지 않은 쓰기", () => {
  it("로그인 페이지로 보내고 저장하지 않는다", async () => {
    expect(await redirectTarget(setWatchedAction("copper", true))).toBe(
      "/login"
    )
    expect(await watchedSlugs()).toEqual([])
    expect(state.revalidatePath).not.toHaveBeenCalled()
  })
})

describe("setWatchedAction", () => {
  beforeEach(async () => {
    const signedIn = await (state.auth as Auth).api.signInEmail({
      body: { email: "admin@example.com", password: "admin-password" },
      returnHeaders: true,
    })
    const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""
    state.headers = new Headers({ cookie })
  })

  it("표시·해제를 저장하고 관심 목록을 다시 만든다", async () => {
    expect(await setWatchedAction("copper", true)).toEqual({
      ok: true,
      watched: true,
    })
    expect(await watchedSlugs()).toEqual(["copper"])
    expect(state.revalidatePath).toHaveBeenCalledWith("/admin/watchlist")

    expect(await setWatchedAction("copper", false)).toEqual({
      ok: true,
      watched: false,
    })
    expect(await watchedSlugs()).toEqual([])
  })

  it("없는 자원은 오류를 돌려준다", async () => {
    expect(await setWatchedAction("unobtainium", true)).toEqual({
      ok: false,
      error: "자원을 찾을 수 없습니다.",
    })
    expect(state.revalidatePath).not.toHaveBeenCalled()
  })
})
