import { int, text } from "./form-data"

export type ManualPrice = {
  resourceId: number
  month: string
  value: number
  source: string
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])(?:-01)?$/

export function parseMonth(raw: string): string | null {
  const match = MONTH.exec(raw)
  return match ? `${match[1]}-${match[2]}-01` : null
}

export function parsePrice(raw: string): number | null {
  const normalized = raw.replaceAll(",", "")
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null
  const value = Number(normalized)
  return value > 0 && Number.isFinite(value) ? value : null
}

export function parseManualPrice(formData: FormData): Parsed<ManualPrice> {
  const resourceId = int(formData, "resourceId")
  if (resourceId === null) return { ok: false, error: "자원을 고르세요." }
  const month = parseMonth(text(formData, "month"))
  if (!month) return { ok: false, error: "연월을 YYYY-MM으로 입력하세요." }
  const value = parsePrice(text(formData, "value"))
  if (value === null) return { ok: false, error: "값은 0보다 큰 숫자입니다." }
  const source = text(formData, "source")
  if (!source) {
    return { ok: false, error: "출처(보고서나 기사 이름)를 입력하세요." }
  }
  return { ok: true, value: { resourceId, month, value, source } }
}
