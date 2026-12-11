"use server"

// `requireAdmin()`은 redirect를 던지므로 try 밖에서 부른다.
import {
  addExposure,
  deleteExposure,
  setExposureReview,
  updateExposure,
  type ExposureInput,
  type ExposureKey,
} from "@/db/admin/exposures"
import { updateIndustry } from "@/db/admin/industries"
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
import { int, oneOf, text } from "@/lib/admin/form-data"
import { failed, type FormState } from "@/lib/admin/form-state"
import { settle } from "@/lib/admin/settle"
import { requireAdmin } from "@/lib/auth/guard"

const ADMIN_PATH = "/admin/exposures"
const INVALID = "입력값이 올바르지 않습니다."

export async function createStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = stockInput(formData)
  if (!input) return failed(INVALID)
  return settle(await createStock(input), ADMIN_PATH)
}

export async function updateStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = int(formData, "id")
  const input = stockInput(formData)
  if (!id || !input) return failed(INVALID)
  return settle(await updateStock(id, input), ADMIN_PATH)
}

export async function deleteStockAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = int(formData, "id")
  if (!id) return failed(INVALID)
  return settle(await deleteStock(id), ADMIN_PATH)
}

export async function addExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = exposureInput(formData)
  if (!input) return failed(INVALID)
  return settle(await addExposure(input), ADMIN_PATH)
}

export async function updateExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const input = exposureInput(formData)
  if (!input) return failed(INVALID)
  return settle(await updateExposure(input), ADMIN_PATH)
}

export async function setExposureReviewAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const key = exposureKey(formData)
  const status = oneOf(formData.get("reviewStatus"), REVIEW_STATUSES)
  if (!key || !status) return failed(INVALID)
  return settle(await setExposureReview(key, status), ADMIN_PATH)
}

export async function deleteExposureAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const key = exposureKey(formData)
  if (!key) return failed(INVALID)
  return settle(await deleteExposure(key), ADMIN_PATH)
}

export async function updateIndustryAction(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()
  const id = int(formData, "id")
  if (!id) return failed(INVALID)
  const input = {
    nameKo: text(formData, "nameKo"),
    description: text(formData, "description"),
  }
  return settle(await updateIndustry(id, input), ADMIN_PATH)
}

function stockInput(formData: FormData): StockInput | null {
  const market = oneOf(formData.get("market"), MARKETS)
  const productType = oneOf(formData.get("productType"), PRODUCT_TYPES)
  if (!market || !productType) return null
  return {
    market,
    ticker: text(formData, "ticker"),
    name: text(formData, "name"),
    productType,
  }
}

function exposureKey(formData: FormData): ExposureKey | null {
  const resourceId = int(formData, "resourceId")
  const stockId = int(formData, "stockId")
  const relation = oneOf(formData.get("relation"), RELATIONS)
  if (!resourceId || !stockId || !relation) return null
  return { resourceId, stockId, relation }
}

function exposureInput(formData: FormData): ExposureInput | null {
  const key = exposureKey(formData)
  const intensity = oneOf(formData.get("intensity"), INTENSITIES)
  if (!key || !intensity) return null
  return { ...key, intensity, rationale: text(formData, "rationale") }
}
