"use server"

import {
  confirmHeldPrice,
  saveManualPrice,
  type ExistingPrice,
} from "@/db/admin/prices"
import { int, text } from "@/lib/admin/form-data"
import { failed, type FormState } from "@/lib/admin/form-state"
import {
  parseManualPrice,
  parseMonth,
  parsePrice,
} from "@/lib/admin/price-form"
import { settle } from "@/lib/admin/settle"
import { requireAdmin } from "@/lib/auth/guard"
import { formatUsd } from "@/lib/prices/format"

const ADMIN_PATH = "/admin/prices"

export async function saveManualPriceAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const parsed = parseManualPrice(formData)
  if (!parsed.ok) return failed(parsed.error)

  const result = await saveManualPrice({
    ...parsed.value,
    overwrite: formData.get("overwrite") === "1",
  })
  if (!result.ok && "existing" in result) {
    return {
      status: "confirm",
      message: `${result.error} 기존 값: ${describe(result.existing)}`,
    }
  }
  return settle(result, ADMIN_PATH, "저장했습니다.")
}

export async function confirmHeldPriceAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const resourceId = int(formData, "resourceId")
  const month = parseMonth(text(formData, "month"))
  if (resourceId === null || !month) return failed("잘못된 요청입니다.")
  let value: number | undefined
  const raw = text(formData, "value")
  if (raw) {
    const parsed = parsePrice(raw)
    if (parsed === null) return failed("값은 0보다 큰 숫자입니다.")
    value = parsed
  }

  return settle(
    await confirmHeldPrice({ resourceId, month, value }),
    ADMIN_PATH
  )
}

function describe(existing: ExistingPrice): string {
  const value = existing.value === null ? "빈 값" : formatUsd(existing.value)
  const method = existing.inputMethod === "manual" ? "수동" : "자동"
  const status = existing.status === "held" ? "보류" : "확정"
  return `${value} (${method}·${status}, 출처 ${existing.source})`
}
