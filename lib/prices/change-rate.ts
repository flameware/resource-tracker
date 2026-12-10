import type { PriceStatus } from "@/db/schema"

export const CHANGE_PERIODS = [
  { key: "1m", months: 1, label: "1개월" },
  { key: "1y", months: 12, label: "1년" },
  { key: "5y", months: 60, label: "5년" },
] as const

export type ChangePeriod = (typeof CHANGE_PERIODS)[number]["key"]

export function periodLabel(period: ChangePeriod): string {
  return CHANGE_PERIODS.find((p) => p.key === period)!.label
}

/** month는 그 달 1일(`YYYY-MM-01`). */
export type PriceRow = {
  month: string
  value: number | null
  status: PriceStatus
}

export type PricePoint = { month: string; value: number }

export type ChangeSummary = {
  latest: PricePoint | null
  /** 비율(0.1 = +10%). 비교할 확정 가격이 없으면 null. */
  rates: Record<ChangePeriod, number | null>
}

export function shiftMonth(month: string, delta: number): string {
  const year = Number(month.slice(0, 4))
  const index = year * 12 + Number(month.slice(5, 7)) - 1 + delta
  const y = Math.floor(index / 12)
  const m = (index % 12) + 1
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-01`
}

/**
 * 변동률: 최신 확정 월 가격과 정확히 그 기간 전 달의 확정 가격을 비교한다. 보류 가격은 쓰지 않고,
 * 그 달이 비었으면 근처 달로 대신하지 않고 비워 둔다.
 */
export function changeRates(rows: readonly PriceRow[]): ChangeSummary {
  const confirmed = new Map<string, number>()
  let latest: PricePoint | null = null
  for (const { month, value, status } of rows) {
    if (status !== "confirmed" || value === null) continue
    confirmed.set(month, value)
    if (!latest || month > latest.month) latest = { month, value }
  }

  const rates = {} as ChangeSummary["rates"]
  for (const { key, months } of CHANGE_PERIODS) {
    const base = latest && confirmed.get(shiftMonth(latest.month, -months))
    rates[key] = latest && base ? latest.value / base - 1 : null
  }
  return { latest, rates }
}
