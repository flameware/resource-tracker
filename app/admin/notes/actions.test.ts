import { beforeEach, describe, expect, it, vi } from "vitest"

import { createNote } from "@/db/admin/notes"
import { getResourceAdminState } from "@/db/admin/resource-state"
import { seedElements } from "@/db/seed/seed-elements"
import { createTestDb, type TestDb } from "@/db/test-db"
import { upsertAdmin } from "@/lib/auth/admin-account"
import { createAuth, type Auth } from "@/lib/auth/server"

const state = vi.hoisted(() => ({
  db: undefined as unknown,
  auth: undefined as unknown,
  headers: new Headers(),
}))
vi.mock("next/headers", () => ({ headers: async () => state.headers }))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => state.db,
}))
vi.mock("@/lib/auth/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/server")>()),
  getAuth: () => state.auth,
}))

const { createNoteAction, deleteNoteAction, updateNoteAction } =
  await import("./actions")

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

function form(fields: Record<string, string>): FormData {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

const notes = async () =>
  (await getResourceAdminState("copper", db))!.notes.map((n) => [
    n.writtenOn,
    n.body,
  ])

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
})

describe("로그인하지 않은 쓰기", () => {
  it("로그인 페이지로 보내고 작성·수정·삭제하지 않는다", async () => {
    await createNote("copper", { writtenOn: "2026-12-01", body: "원래" }, db)
    const [note] = (await getResourceAdminState("copper", db))!.notes

    const input = form({ writtenOn: "2026-12-02", body: "침입" })
    expect(await redirectTarget(createNoteAction("copper", input))).toBe(
      "/login"
    )
    expect(
      await redirectTarget(updateNoteAction("copper", note!.id, input))
    ).toBe("/login")
    expect(await redirectTarget(deleteNoteAction("copper", note!.id))).toBe(
      "/login"
    )
    expect(await notes()).toEqual([["2026-12-01", "원래"]])
  })
})

describe("관리자", () => {
  beforeEach(async () => {
    const signedIn = await (state.auth as Auth).api.signInEmail({
      body: { email: "admin@example.com", password: "admin-password" },
      returnHeaders: true,
    })
    const cookie = signedIn.headers.get("set-cookie")?.split(";")[0] ?? ""
    state.headers = new Headers({ cookie })
  })

  it("작성·수정·삭제를 저장하고 바뀐 목록을 날짜 최근 순으로 돌려준다", async () => {
    await createNoteAction(
      "copper",
      form({ writtenOn: "2026-11-01", body: "  공급 차질  " })
    )
    const created = await createNoteAction(
      "copper",
      form({ writtenOn: "2026-12-01", body: "재고 감소" })
    )
    expect(created.ok && created.notes.map((n) => n.body)).toEqual([
      "재고 감소",
      "공급 차질",
    ])

    const older = created.ok ? created.notes[1]! : null
    const updated = await updateNoteAction(
      "copper",
      older!.id,
      form({ writtenOn: "2026-12-10", body: "공급 차질 해소" })
    )
    expect(updated).toMatchObject({ ok: true })
    expect(await notes()).toEqual([
      ["2026-12-10", "공급 차질 해소"],
      ["2026-12-01", "재고 감소"],
    ])

    expect(await deleteNoteAction("copper", older!.id)).toMatchObject({
      ok: true,
    })
    expect(await notes()).toEqual([["2026-12-01", "재고 감소"]])
  })

  it("빈 본문은 거부한다", async () => {
    expect(
      await createNoteAction(
        "copper",
        form({ writtenOn: "2026-12-01", body: "  " })
      )
    ).toEqual({ ok: false, error: "메모 내용을 입력하세요." })
    expect(await notes()).toEqual([])
  })

  it("없는 날짜는 거부한다", async () => {
    for (const writtenOn of ["", "2026-13-01", "2026-02-30", "2026/12/01"]) {
      expect(
        await createNoteAction("copper", form({ writtenOn, body: "메모" }))
      ).toEqual({ ok: false, error: "날짜를 YYYY-MM-DD로 입력하세요." })
    }
    expect(await notes()).toEqual([])
  })
})
