"use server"

// 서버 액션은 화면과 상관없이 POST로 바로 불릴 수 있다. 그래서 액션마다 `requireAdmin()`을
// 먼저 부르고(redirect를 던지므로 try 밖), FormData를 믿지 않고 값 집합까지 확인한다.
import { revalidatePath } from "next/cache"

import {
  addExposure,
  deleteExposure,
  setExposureReview,
  updateExposure,
  type ExposureInput,
  type ExposureKey,
} from "@/db/admin/exposures"
import { updateIndustry } from "@/db/admin/industries"
import type { MutationResult } from "@/db/admin/mutation-result"
import {
  createStock,
  deleteStock,
  updateStock,
  type StockInput,
} from "@/db/admin/stocks"
import {
  INTENSITIES,
  MARKETS,
  PRODUCT_TYPES,
  RELATIONS,
  REVIEW_STATUSES,
} from "@/db/schema"
import { requireAdmin } from "@/lib/auth/guard"

import type { FormState } from "./form-state"

const ADMIN_PATH = "/admin/exposures"
const INVALID = "입력값이 올바르지 않습니다."

export async function createStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = stockInput(formData)
  if (!input) return { error: INVALID }
  return settle(await createStock(input))
}

export async function updateStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = positiveInt(formData.get("id"))
  const input = stockInput(formData)
  if (!id || !input) return { error: INVALID }
  return settle(await updateStock(id, input))
}

export async function deleteStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = positiveInt(formData.get("id"))
  if (!id) return { error: INVALID }
  return settle(await deleteStock(id))
}

export async function addExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = exposureInput(formData)
  if (!input) return { error: INVALID }
  return settle(await addExposure(input))
}

export async function updateExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = exposureInput(formData)
  if (!input) return { error: INVALID }
  return settle(await updateExposure(input))
}

export async function setExposureReviewAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const key = exposureKey(formData)
  const status = oneOf(formData.get("reviewStatus"), REVIEW_STATUSES)
  if (!key || !status) return { error: INVALID }
  return settle(await setExposureReview(key, status))
}

export async function deleteExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const key = exposureKey(formData)
  if (!key) return { error: INVALID }
  return settle(await deleteExposure(key))
}

export async function updateIndustryAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = positiveInt(formData.get("id"))
  const nameKo = formData.get("nameKo")
  const description = formData.get("description") ?? ""
  if (!id || typeof nameKo !== "string" || typeof description !== "string")
    return { error: INVALID }
  return settle(await updateIndustry(id, { nameKo, description }))
}

function settle(result: MutationResult): FormState {
  if (!result.ok) return { error: result.error }
  for (const path of result.revalidate) revalidatePath(path)
  revalidatePath(ADMIN_PATH)
  return { ok: true }
}

function stockInput(formData: FormData): StockInput | null {
  const market = oneOf(formData.get("market"), MARKETS)
  const productType = oneOf(formData.get("productType"), PRODUCT_TYPES)
  const ticker = formData.get("ticker")
  const name = formData.get("name")
  if (!market || !productType) return null
  if (typeof ticker !== "string" || typeof name !== "string") return null
  return { market, ticker, name, productType }
}

function exposureKey(formData: FormData): ExposureKey | null {
  const resourceId = positiveInt(formData.get("resourceId"))
  const stockId = positiveInt(formData.get("stockId"))
  const relation = oneOf(formData.get("relation"), RELATIONS)
  if (!resourceId || !stockId || !relation) return null
  return { resourceId, stockId, relation }
}

function exposureInput(formData: FormData): ExposureInput | null {
  const key = exposureKey(formData)
  const intensity = oneOf(formData.get("intensity"), INTENSITIES)
  const rationale = formData.get("rationale")
  if (!key || !intensity || typeof rationale !== "string") return null
  return { ...key, intensity, rationale }
}

function positiveInt(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null
  const n = Number(value)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

function oneOf<T extends string>(
  value: FormDataEntryValue | null,
  values: readonly T[]
): T | null {
  return values.find((v) => v === value) ?? null
}
