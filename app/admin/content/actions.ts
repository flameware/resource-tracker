"use server"

import { saveResourceContent, setReviewStatus } from "@/db/queries/content"
import type { ReviewStatus } from "@/db/schema"
import { text } from "@/lib/admin/form-data"
import { failed, type FormState } from "@/lib/admin/form-state"
import { settle } from "@/lib/admin/settle"
import { requireAdmin } from "@/lib/auth/guard"
import { parseContentForm } from "@/lib/content-form"

const ADMIN_PATH = "/admin/content"

export async function saveContent(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const slug = text(formData, "slug")
  if (!slug) return failed("자원을 찾지 못했습니다.")

  const parsed = parseContentForm(formData)
  if (!parsed.ok) return failed(...parsed.errors)

  return settle(
    await saveResourceContent(slug, parsed.value),
    ADMIN_PATH,
    "저장했습니다. 상세 페이지와 홈에 반영됩니다."
  )
}

async function changeStatus(formData: FormData, status: ReviewStatus) {
  await requireAdmin()

  const slug = text(formData, "slug")
  if (!slug) return
  settle(await setReviewStatus(slug, status), ADMIN_PATH)
}

export async function markReviewed(formData: FormData) {
  await changeStatus(formData, "reviewed")
}

export async function markDraft(formData: FormData) {
  await changeStatus(formData, "draft")
}
