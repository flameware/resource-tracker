"use server"

import { revalidatePath } from "next/cache"

import {
  confirmHeldPrice,
  saveManualPrice,
  type ExistingPrice,
} from "@/db/admin/prices"
import {
  manualPriceFields,
  parseManualPrice,
  parseMonth,
  parsePrice,
  parseResourceId,
  type ManualPriceFields,
} from "@/lib/admin/price-form"
import { requireAdmin } from "@/lib/auth/guard"

export type ManualPriceState =
  | Record<string, never>
  | { status: "saved"; message: string }
  | { status: "error"; message: string; fields: ManualPriceFields }
  | {
      status: "confirm_overwrite"
      message: string
      fields: ManualPriceFields
      existing: ExistingPrice
    }

export async function saveManualPriceAction(
  _previous: ManualPriceState,
  formData: FormData
): Promise<ManualPriceState> {
  await requireAdmin()

  const fields = manualPriceFields(formData)
  const parsed = parseManualPrice(fields)
  if (!parsed.ok) return { status: "error", message: parsed.error, fields }

  const result = await saveManualPrice({
    ...parsed.value,
    overwrite: formData.get("overwrite") === "1",
  })
  switch (result.status) {
    case "not_found":
      return { status: "error", message: "없는 자원입니다.", fields }
    case "not_grade_b":
      return {
        status: "error",
        message: "수동 입력은 B등급 자원만 받습니다.",
        fields,
      }
    case "exists":
      return {
        status: "confirm_overwrite",
        message: "이 달에는 이미 값이 있습니다. 덮어쓸까요?",
        fields,
        existing: result.existing,
      }
    case "saved":
      revalidateResource(result.slug)
      return { status: "saved", message: "저장했습니다." }
  }
}

export type ConfirmHeldState =
  | Record<string, never>
  | { status: "confirmed" }
  | { status: "error"; message: string }

export async function confirmHeldPriceAction(
  _previous: ConfirmHeldState,
  formData: FormData
): Promise<ConfirmHeldState> {
  await requireAdmin()

  const field = (key: string) => {
    const value = formData.get(key)
    return typeof value === "string" ? value.trim() : ""
  }
  const resourceId = parseResourceId(field("resourceId"))
  const month = parseMonth(field("month"))
  if (resourceId === null || !month) {
    return { status: "error", message: "잘못된 요청입니다." }
  }
  let value: number | undefined
  if (field("value")) {
    const parsed = parsePrice(field("value"))
    if (parsed === null) {
      return { status: "error", message: "값은 0보다 큰 숫자입니다." }
    }
    value = parsed
  }

  const result = await confirmHeldPrice({ resourceId, month, value })
  switch (result.status) {
    case "not_held":
      return { status: "error", message: "이미 확정됐거나 없는 값입니다." }
    case "value_required":
      return { status: "error", message: "빈 값은 값을 넣어야 확정합니다." }
    case "confirmed":
      revalidateResource(result.slug)
      return { status: "confirmed" }
  }
}

function revalidateResource(slug: string) {
  revalidatePath("/")
  revalidatePath(`/resources/${slug}`)
}
