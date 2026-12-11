import { beforeEach, describe, expect, it, vi } from "vitest"

import { createNote } from "@/db/admin/notes"
import { setWatched } from "@/db/admin/watchlist"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"
import { upsertAdmin } from "@/lib/auth/admin-account"
import { createAuth, type Auth } from "@/lib/auth/server"

const state = vi.hoisted(() => ({
  db: undefined as unknown,
  auth: undefined as unknown,
}))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => state.db,
}))
vi.mock("@/lib/auth/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/server")>()),
  getAuth: () => state.auth,
}))

const { GET } = await import("./route")

let db: TestDb
let cookie: string

function get(slug: string, headers: HeadersInit = {}) {
  return GET(
    new Request(`http://localhost/api/resources/${slug}/admin`, { headers }),
    { params: Promise.resolve({ slug }) }
  )
}

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  await upsertAdmin(db, {
    email: "admin@example.com",
    password: "admin-password",
  })
  state.db = db
  const auth: Auth = createAuth(db)
  state.auth = auth
  const signedIn = await auth.api.signInEmail({
    body: { email: "admin@example.com", password: "admin-password" },
    returnHeaders: true,
  })
  cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""
  await setWatched("copper", true, db)
  await createNote(
    "copper",
    { writtenOn: "2026-12-01", body: "비공개 메모" },
    db
  )
})

describe("로그인하지 않은 요청", () => {
  it("401이고 관심 여부와 메모를 싣지 않는다", async () => {
    const response = await get("copper")

    expect(response.status).toBe(401)
    const body = await response.text()
    expect(body).not.toContain("watched")
    expect(body).not.toContain("비공개 메모")
  })

  it("틀린 세션 쿠키도 401", async () => {
    const response = await get("copper", {
      cookie: "better-auth.session_token=forged",
    })
    expect(response.status).toBe(401)
  })
})

describe("관리자 요청", () => {
  it("관심 여부를 돌려주고 캐시하지 않는다", async () => {
    const watched = await get("copper", { cookie })
    expect(watched.status).toBe(200)
    expect(await watched.json()).toMatchObject({ watched: true })
    expect(watched.headers.get("cache-control")).toBe("private, no-store")

    expect(await (await get("lithium", { cookie })).json()).toEqual({
      watched: false,
      notes: [],
    })
  })

  it("자원 메모를 날짜와 함께 돌려준다", async () => {
    const response = await get("copper", { cookie })
    expect((await response.json()).notes).toEqual([
      { id: expect.any(Number), writtenOn: "2026-12-01", body: "비공개 메모" },
    ])
  })

  it("없는 자원은 404", async () => {
    expect((await get("unobtainium", { cookie })).status).toBe(404)
  })
})
