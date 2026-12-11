/**
 * 관리 화면의 자원 콘텐츠 폼을 읽고 검증한다. 서버 액션이 FormData를 그대로 넘긴다.
 *
 * 생산국·용도 비중 목록은 클라이언트 폼이 JSON 한 칸(`productions`, `usages`)에 담아 보낸다.
 * 비중은 0 초과 100 이하이고, 같은 기준 연도의 비중 합은 100을 넘지 않는다.
 */

export type ProductionInput = {
  countryCode: string
  share: number
  year: number
}

/** 기존 산업은 id로, 새 산업은 이름과 slug로 적는다. */
export type IndustryRef = { id: number } | { nameKo: string; slug: string }

export type UsageInput = { industry: IndustryRef; share: number; year: number }

export type ContentInput = {
  summary: string | null
  priceDrivers: string | null
  notInvestableReason: string | null
  productions: ProductionInput[]
  usages: UsageInput[]
}

export type ParseResult =
  { ok: true; value: ContentInput } | { ok: false; errors: string[] }

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const MESSAGES = {
  share: (what: string) => `${what} 비중은 0보다 크고 100 이하여야 합니다.`,
  year: "기준 연도가 올바르지 않습니다.",
  country: "나라 코드는 두 글자(ISO 3166-1)로 적습니다.",
  industry:
    "용도마다 산업을 고르거나, 새 산업의 이름과 slug(영문 소문자·숫자·하이픈)를 적습니다.",
}

function text(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

function number(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  if (typeof value !== "string" || value.trim() === "") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function share(value: unknown): number | null {
  const n = number(value)
  return n !== null && n > 0 && n <= 100 ? n : null
}

function year(value: unknown): number | null {
  const n = number(value)
  return n !== null && Number.isInteger(n) && n >= 1900 && n <= 2100 ? n : null
}

function rows(value: FormDataEntryValue | null): unknown[] | null {
  if (typeof value !== "string" || value === "") return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function field(row: unknown, key: string): unknown {
  return typeof row === "object" && row !== null
    ? (row as Record<string, unknown>)[key]
    : undefined
}

function industry(value: unknown): IndustryRef | null {
  const id = number(field(value, "id"))
  if (id !== null && Number.isInteger(id) && id > 0) return { id }
  const nameKo = field(value, "nameKo")
  const slug = field(value, "slug")
  if (typeof nameKo !== "string" || typeof slug !== "string") return null
  const name = nameKo.trim()
  const s = slug.trim()
  return name !== "" && SLUG.test(s) ? { nameKo: name, slug: s } : null
}

// 비중은 소수 첫째 자리까지 적으므로, 합은 소수 둘째 자리에서 반올림해 비교한다.
function overflowingYears(items: { share: number; year: number }[]) {
  const totals = new Map<number, number>()
  for (const { share, year } of items) {
    totals.set(year, (totals.get(year) ?? 0) + share)
  }
  return [...totals]
    .map(([year, total]) => ({ year, total: Math.round(total * 100) / 100 }))
    .filter(({ total }) => total > 100)
    .sort((a, b) => b.year - a.year)
}

function parseProductions(raw: unknown[], errors: Set<string>) {
  const parsed: ProductionInput[] = []
  const seen = new Set<string>()
  for (const row of raw) {
    const code = field(row, "countryCode")
    const countryCode =
      typeof code === "string" ? code.trim().toUpperCase() : ""
    const s = share(field(row, "share"))
    const y = year(field(row, "year"))
    if (!/^[A-Z]{2}$/.test(countryCode)) errors.add(MESSAGES.country)
    if (s === null) errors.add(MESSAGES.share("생산국"))
    if (y === null) errors.add(MESSAGES.year)
    if (!/^[A-Z]{2}$/.test(countryCode) || s === null || y === null) continue

    const key = `${y}:${countryCode}`
    if (seen.has(key)) {
      errors.add(`${y}년 생산국 ${countryCode}이 두 번 있습니다.`)
      continue
    }
    seen.add(key)
    parsed.push({ countryCode, share: s, year: y })
  }
  for (const { year, total } of overflowingYears(parsed)) {
    errors.add(`${year}년 생산국 비중의 합이 100을 넘습니다(${total}).`)
  }
  return parsed
}

function parseUsages(raw: unknown[], errors: Set<string>) {
  const parsed: UsageInput[] = []
  const seen = new Set<string>()
  for (const row of raw) {
    const ref = industry(field(row, "industry"))
    const s = share(field(row, "share"))
    const y = year(field(row, "year"))
    if (ref === null) errors.add(MESSAGES.industry)
    if (s === null) errors.add(MESSAGES.share("용도"))
    if (y === null) errors.add(MESSAGES.year)
    if (ref === null || s === null || y === null) continue

    const key = `${y}:${"id" in ref ? `id:${ref.id}` : `slug:${ref.slug}`}`
    if (seen.has(key)) {
      errors.add(`${y}년 용도에 같은 산업이 두 번 있습니다.`)
      continue
    }
    seen.add(key)
    parsed.push({ industry: ref, share: s, year: y })
  }
  for (const { year, total } of overflowingYears(parsed)) {
    errors.add(`${year}년 용도 비중의 합이 100을 넘습니다(${total}).`)
  }
  return parsed
}

export function parseContentForm(formData: FormData): ParseResult {
  const errors = new Set<string>()

  const productionRows = rows(formData.get("productions"))
  if (productionRows === null) errors.add("생산국 비중을 읽지 못했습니다.")
  const usageRows = rows(formData.get("usages"))
  if (usageRows === null) errors.add("용도 비중을 읽지 못했습니다.")

  const productions = parseProductions(productionRows ?? [], errors)
  const usages = parseUsages(usageRows ?? [], errors)

  if (errors.size > 0) return { ok: false, errors: [...errors] }
  return {
    ok: true,
    value: {
      summary: text(formData.get("summary")),
      priceDrivers: text(formData.get("priceDrivers")),
      notInvestableReason: text(formData.get("notInvestableReason")),
      productions,
      usages,
    },
  }
}
