/** 출처와 무관한 달 계산. 연월은 `YYYY-MM`, 월 가격의 달은 그 달 1일(`YYYY-MM-01`)이다. */

/** `YYYY-MM` 두 끝을 포함하는 기간. */
export type MonthRange = { from: string; to: string }

export function addMonths(yearMonth: string, months: number): string {
  const [year, month] = yearMonth.split("-").map(Number)
  const index = year! * 12 + (month! - 1) + months
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`
}

export function previousMonthKst(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  return addMonths(kst.toISOString().slice(0, 7), -1)
}

/** 기간을 앞에서부터 최대 `months`개월씩 자른다. */
export function splitRange(range: MonthRange, months: number): MonthRange[] {
  const result: MonthRange[] = []
  for (
    let from = range.from;
    from <= range.to;
    from = addMonths(from, months)
  ) {
    const to = addMonths(from, months - 1)
    result.push({ from, to: to < range.to ? to : range.to })
  }
  return result
}

/**
 * Pink Sheet·IMF 시트의 연월 칸(`2026M11`, IMF는 `2026M1`도 쓴다)을 `YYYY-MM-01`로. 형식이 다르면 null.
 */
export function parseSheetMonth(cell: unknown): string | null {
  const match =
    typeof cell === "string" ? /^(\d{4})M(\d{1,2})$/.exec(cell.trim()) : null
  const month = match ? Number(match[2]) : 0
  if (!match || month < 1 || month > 12) return null
  return `${match[1]}-${String(month).padStart(2, "0")}-01`
}
