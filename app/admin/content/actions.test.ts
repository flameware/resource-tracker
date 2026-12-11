import { redirect } from "next/navigation"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { getResourceContent } from "@/db/queries/content"
import { resources } from "@/db/schema"
import { createTestDb, type TestDb } from "@/db/test-db"

const { requireAdmin, revalidatePath, testDb } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  testDb: { current: undefined as unknown },
}))
vi.mock("@/lib/auth/guard", () => ({ requireAdmin }))
vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("@/db/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/index")>()),
  getDb: () => testDb.current,
}))

const { markDraft, markReviewed, saveContent } = await import("./actions")

let db: TestDb

function signedOut() {
  requireAdmin.mockImplementation(async () => redirect("/login"))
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

function contentForm(fields: Record<string, unknown>): FormData {
  const data = new FormData()
  data.set("slug", "copper")
  data.set("summary", "")
  data.set("priceDrivers", "")
  data.set("notInvestableReason", "")
  data.set("productions", "[]")
  data.set("usages", "[]")
  for (const [key, value] of Object.entries(fields)) {
    data.set(key, typeof value === "string" ? value : JSON.stringify(value))
  }
  return data
}

function slugForm(slug = "copper") {
  const data = new FormData()
  data.set("slug", slug)
  return data
}

beforeEach(async () => {
  db = await createTestDb()
  testDb.current = db
  requireAdmin.mockReset()
  requireAdmin.mockResolvedValue({ user: { email: "admin@example.com" } })
  revalidatePath.mockReset()
  await db.insert(resources).values({
    slug: "copper",
    kind: "element",
    nameKo: "구리",
    nameEn: "Copper",
    symbol: "Cu",
    atomicNumber: 29,
    gridRow: 4,
    gridCol: 11,
  })
})

describe("saveContent", () => {
  it("저장하고 자원 상세와 홈을 다시 생성한다", async () => {
    const state = await saveContent(
      { status: "idle" },
      contentForm({
        summary: "전기를 잘 통한다.",
        productions: [{ countryCode: "CL", share: 23, year: 2024 }],
      })
    )

    expect(state).toMatchObject({ status: "saved" })
    const content = await getResourceContent("copper", db)
    expect(content?.summary).toBe("전기를 잘 통한다.")
    expect(content?.productions).toEqual([
      { countryCode: "CL", share: 23, year: 2024 },
    ])
    expect(revalidatePath).toHaveBeenCalledWith("/resources/copper")
    expect(revalidatePath).toHaveBeenCalledWith("/")
  })

  it("검증에 실패하면 저장하지 않고 이유를 돌려준다", async () => {
    const state = await saveContent(
      { status: "idle" },
      contentForm({
        summary: "바뀌면 안 된다",
        productions: [
          { countryCode: "CL", share: 60, year: 2024 },
          { countryCode: "PE", share: 50, year: 2024 },
        ],
      })
    )

    expect(state).toEqual({
      status: "error",
      errors: ["2024년 생산국 비중의 합이 100을 넘습니다(110)."],
    })
    expect((await getResourceContent("copper", db))?.summary).toBeNull()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("로그인하지 않았으면 로그인 페이지로 보내고 아무것도 쓰지 않는다", async () => {
    signedOut()
    expect(
      await redirectTarget(
        saveContent({ status: "idle" }, contentForm({ summary: "침입" }))
      )
    ).toBe("/login")
    expect((await getResourceContent("copper", db))?.summary).toBeNull()
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe("검수 상태 전환", () => {
  it("검수 완료로 바꾸고 다시 생성한다", async () => {
    await markReviewed(slugForm())
    expect((await getResourceContent("copper", db))?.reviewStatus).toBe(
      "reviewed"
    )
    expect(revalidatePath).toHaveBeenCalledWith("/resources/copper")
    expect(revalidatePath).toHaveBeenCalledWith("/")
  })

  it("검수 완료 후 내용을 고쳐도 검수 완료로 남고, 초안으로 되돌리는 건 따로 한다", async () => {
    await markReviewed(slugForm())
    await saveContent({ status: "idle" }, contentForm({ summary: "고침" }))
    expect((await getResourceContent("copper", db))?.reviewStatus).toBe(
      "reviewed"
    )

    await markDraft(slugForm())
    expect((await getResourceContent("copper", db))?.reviewStatus).toBe("draft")
  })

  it("로그인하지 않았으면 상태를 바꾸지 않는다", async () => {
    signedOut()
    expect(await redirectTarget(markReviewed(slugForm()))).toBe("/login")
    expect((await getResourceContent("copper", db))?.reviewStatus).toBe("draft")
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
