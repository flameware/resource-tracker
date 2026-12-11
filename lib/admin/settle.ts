import { revalidatePath } from "next/cache"

import type { MutationResult } from "@/db/admin/mutation-result"

import { failed, type FormState } from "./form-state"

// 공개 페이지는 정적 생성이라, 바뀐 자원의 상세와 홈을 관리 화면과 함께 다시 만든다.
export function settle(
  result: MutationResult,
  adminPath: string,
  message?: string
): FormState {
  if (!result.ok) return failed(result.error)
  for (const path of result.revalidate) revalidatePath(path)
  revalidatePath(adminPath, "layout")
  return message ? { status: "ok", message } : { status: "ok" }
}
