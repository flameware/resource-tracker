import { beforeEach, describe, expect, it } from "vitest"

import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { createNote, deleteNote, updateNote } from "./notes"
import { getResourceAdminState } from "./resource-state"

let db: TestDb

const notesOf = async (slug: string) =>
  (await getResourceAdminState(slug, db))!.notes

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

describe("createNote", () => {
  it("저장한 메모를 날짜 최근 순으로 돌려준다", async () => {
    await createNote(
      "copper",
      { writtenOn: "2026-11-02", body: "칠레 파업" },
      db
    )
    await createNote(
      "copper",
      { writtenOn: "2026-12-01", body: "재고 감소" },
      db
    )
    const result = await createNote(
      "copper",
      { writtenOn: "2026-01-15", body: "연초 전망" },
      db
    )

    expect(result).toMatchObject({ ok: true })
    const notes = await notesOf("copper")
    expect(notes.map((n) => [n.writtenOn, n.body])).toEqual([
      ["2026-12-01", "재고 감소"],
      ["2026-11-02", "칠레 파업"],
      ["2026-01-15", "연초 전망"],
    ])
    expect(result.ok && result.notes).toEqual(notes)
  })

  it("같은 날짜면 나중에 쓴 메모가 먼저다", async () => {
    await createNote("copper", { writtenOn: "2026-12-01", body: "첫째" }, db)
    await createNote("copper", { writtenOn: "2026-12-01", body: "둘째" }, db)
    expect((await notesOf("copper")).map((n) => n.body)).toEqual([
      "둘째",
      "첫째",
    ])
  })

  it("다른 자원의 메모는 섞이지 않는다", async () => {
    await createNote("copper", { writtenOn: "2026-12-01", body: "구리" }, db)
    expect(await notesOf("lithium")).toEqual([])
  })

  it("없는 자원은 거부한다", async () => {
    expect(
      await createNote(
        "unobtainium",
        { writtenOn: "2026-12-01", body: "x" },
        db
      )
    ).toEqual({ ok: false, error: "자원을 찾을 수 없습니다." })
  })
})

describe("updateNote", () => {
  it("날짜와 본문을 바꾸고 순서를 다시 맞춘다", async () => {
    await createNote("copper", { writtenOn: "2026-11-01", body: "옛 메모" }, db)
    await createNote("copper", { writtenOn: "2026-12-01", body: "새 메모" }, db)
    const [newer, older] = await notesOf("copper")

    const result = await updateNote(
      "copper",
      older!.id,
      { writtenOn: "2026-12-05", body: "고친 메모" },
      db
    )

    expect(result).toMatchObject({ ok: true })
    expect(
      (await notesOf("copper")).map((n) => [n.id, n.writtenOn, n.body])
    ).toEqual([
      [older!.id, "2026-12-05", "고친 메모"],
      [newer!.id, "2026-12-01", "새 메모"],
    ])
  })

  it("다른 자원의 메모 번호로는 고치지 못한다", async () => {
    await createNote("copper", { writtenOn: "2026-12-01", body: "구리" }, db)
    const [note] = await notesOf("copper")

    expect(
      await updateNote(
        "lithium",
        note!.id,
        { writtenOn: "2026-12-01", body: "바꿈" },
        db
      )
    ).toEqual({ ok: false, error: "메모를 찾을 수 없습니다." })
    expect((await notesOf("copper"))[0]!.body).toBe("구리")
  })
})

describe("deleteNote", () => {
  it("지운 메모는 목록에서 빠진다", async () => {
    await createNote("copper", { writtenOn: "2026-11-01", body: "남김" }, db)
    await createNote("copper", { writtenOn: "2026-12-01", body: "지움" }, db)
    const [target] = await notesOf("copper")

    const result = await deleteNote("copper", target!.id, db)

    expect(result).toMatchObject({ ok: true })
    expect((await notesOf("copper")).map((n) => n.body)).toEqual(["남김"])
  })

  it("없는 메모는 거부한다", async () => {
    expect(await deleteNote("copper", 999, db)).toEqual({
      ok: false,
      error: "메모를 찾을 수 없습니다.",
    })
  })
})
