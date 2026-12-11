/** 관리 화면 가격 폼의 FormData 해석. 서버 액션은 FormData를 믿지 않는다. */

export type ManualPriceFields = {
  resourceId: string
  month: string
  value: string
  source: string
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])(?:-01)?$/

function text(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === "string" ? value.trim() : ""
}

export function manualPriceFields(formData: FormData): ManualPriceFields {
  return {
    resourceId: text(formData, "resourceId"),
    month: text(formData, "month"),
    value: text(formData, "value"),
    source: text(formData, "source"),
  }
}

export function parseResourceId(raw: string): number | null {
  return /^\d+$/.test(raw) ? Number(raw) : null
}

/** `YYYY-MM` 또는 `YYYY-MM-01`을 그 달 1일(`YYYY-MM-01`)로. */
export function parseMonth(raw: string): string | null {
  const match = MONTH.exec(raw)
  return match ? `${match[1]}-${match[2]}-01` : null
}

/** 양수 가격. 천 단위 쉼표는 허용한다. */
export function parsePrice(raw: string): number | null {
  const normalized = raw.replaceAll(",", "")
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null
  const value = Number(normalized)
  return value > 0 && Number.isFinite(value) ? value : null
}

export function parseManualPrice(fields: ManualPriceFields): Parsed<{
  resourceId: number
  month: string
  value: number
  source: string
}> {
  const resourceId = parseResourceId(fields.resourceId)
  if (resourceId === null) return { ok: false, error: "자원을 고르세요." }
  const month = parseMonth(fields.month)
  if (!month) return { ok: false, error: "연월을 YYYY-MM으로 입력하세요." }
  const value = parsePrice(fields.value)
  if (value === null) return { ok: false, error: "값은 0보다 큰 숫자입니다." }
  if (!fields.source) {
    return { ok: false, error: "출처(보고서나 기사 이름)를 입력하세요." }
  }
  return {
    ok: true,
    value: { resourceId, month, value, source: fields.source },
  }
}
