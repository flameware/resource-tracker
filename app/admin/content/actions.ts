"use server"

import { revalidatePath } from "next/cache"

import { saveResourceContent, setReviewStatus } from "@/db/queries/content"
import type { ReviewStatus } from "@/db/schema"
import { requireAdmin } from "@/lib/auth/guard"
import { parseContentForm } from "@/lib/content-form"

export type SaveContentState =
  | { status: "idle" }
  | { status: "saved"; savedAt: number }
  | { status: "error"; errors: string[] }

function slugOf(formData: FormData): string | null {
  const slug = formData.get("slug")
  return typeof slug === "string" && slug !== "" ? slug : null
}

// 공개 페이지는 정적 생성이라, 바뀐 자원의 상세와 홈(주기율표)을 다시 만든다.
function revalidateResource(slug: string) {
  revalidatePath(`/resources/${slug}`)
  revalidatePath("/")
  revalidatePath("/admin/content", "layout")
}

export async function saveContent(
  _previous: SaveContentState,
  formData: FormData
): Promise<SaveContentState> {
  await requireAdmin()

  const slug = slugOf(formData)
  if (!slug) return { status: "error", errors: ["자원을 찾지 못했습니다."] }

  const parsed = parseContentForm(formData)
  if (!parsed.ok) return { status: "error", errors: parsed.errors }

  const saved = await saveResourceContent(slug, parsed.value)
  if (!saved.ok) return { status: "error", errors: [saved.error] }

  revalidateResource(slug)
  return { status: "saved", savedAt: Date.now() }
}

async function changeStatus(formData: FormData, status: ReviewStatus) {
  await requireAdmin()

  const slug = slugOf(formData)
  if (!slug || !(await setReviewStatus(slug, status))) return
  revalidateResource(slug)
}

export async function markReviewed(formData: FormData) {
  await changeStatus(formData, "reviewed")
}

export async function markDraft(formData: FormData) {
  await changeStatus(formData, "draft")
}
