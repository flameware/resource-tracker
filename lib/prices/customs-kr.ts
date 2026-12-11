/**
 * 한국 관세청 품목별·국가별 수입 실적(공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)")으로 낸 월별 수입 단가.
 *
 * - 국가 코드(`cntyCd`) 없이 부르면 모든 나라의 행이 한 번에 온다. 달마다 나라를 합쳐
 *   Σ수입금액(USD, CIF) ÷ Σ수입량(kg)을 낸다.
 * - 수입량 합이 시리즈별 기준선 미만인 달은 소량 샘플 단가라 값을 내지 않는다.
 * - 한 요청의 조회 기간은 1년 이내다.
 * - 서비스 키는 공공데이터포털이 준 Encoding 키를 그대로 주소에 붙인다(다시 인코딩하면 30 오류). 키가 주소에
 *   실리므로 에러 메시지에는 주소를 넣지 않는다.
 */
import type { MonthlyValue } from "./observations"

export const CUSTOMS_KR_API =
  "https://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList"

/**
 * HS 코드 → 월 수입량 기준선(kg). 그 달 수입량 합이 이보다 적으면 소량 샘플 단가라 값을 내지 않는다.
 * 2017-01~2026-11 실제 수입량(모든 나라 합)을 보고 "단가가 튀는 소량 달만 걸러지는" 값으로 정했다.
 */
export const MIN_MONTHLY_IMPORT_KG: Readonly<Record<string, number>> = {
  // 갈륨: 50kg 미만 달 단가는 kg당 약 200~11,000달러로 흩어진다.
  "8112923000": 50,
  // 마그네슘 괴: 월 최소 약 510t이고 단가가 고르다. 끊긴 달의 극소량만 거르는 안전선이다.
  "8104110000": 10_000,
  // 로듐: 월 38~330kg이고 모든 달 단가가 시세와 맞는다. 극소량만 거른다.
  "7110310000": 10,
  // 텅스텐산염(APT): 100kg 미만 달(6~89kg)은 kg당 84~508달러로 이웃 달의 2배를 넘는다.
  "2841800000": 100,
  // 금속 영구자석: 월 최소 약 99t이고 단가가 고르다.
  "8505119000": 10_000,
  // 인듐: 월 최소 약 2.3t이고 단가가 고르다.
  "8112925000": 500,
  // 안티모니: 월 최소 약 20t이고 단가가 고르다.
  "8110100000": 1_000,
  // 니오븀: 200kg 미만 달 단가는 kg당 약 90~3,000달러로 흩어진다(물량 있는 달은 대개 60~120달러).
  // 2022년은 모든 달이 이 구간이라 빈다.
  "8112926000": 200,
  // 게르마늄: 30kg 미만 달은 kg당 170~16,000달러로 흩어진다. 남는 달이 해마다 몇 개뿐이다.
  "8112921000": 30,
}

export class CustomsKrError extends Error {
  override name = "CustomsKrError"
}

/** `YYYY-MM` 두 끝을 포함하는 기간. */
export type MonthRange = { from: string; to: string }

type MonthlyImport = { month: string; usd: number; kg: number }

const WINDOW_MONTHS = 12

/** `YYYY-MM`에 달 수를 더한다. */
export function addMonths(yearMonth: string, months: number): string {
  const [year, month] = yearMonth.split("-").map(Number)
  const index = year! * 12 + (month! - 1) + months
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`
}

/** 한국 시간 기준 전월(`YYYY-MM`). 매월 15일쯤 전월까지 반영되고, 반영 전이면 그 달이 빠질 뿐이다. */
export function previousMonthKst(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  return addMonths(kst.toISOString().slice(0, 7), -1)
}

/** 한 요청의 조회 기간이 1년 이내가 되도록 나눈다. */
function windows({ from, to }: MonthRange): MonthRange[] {
  const result: MonthRange[] = []
  for (let start = from; start <= to; start = addMonths(start, WINDOW_MONTHS)) {
    const end = addMonths(start, WINDOW_MONTHS - 1)
    result.push({ from: start, to: end < to ? end : to })
  }
  return result
}

function text(xml: string, tag: string): string | undefined {
  return new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1]
}

function parseImports(xml: string): MonthlyImport[] {
  // 키 오류 등은 게이트웨이가 다른 모양(OpenAPI_ServiceResponse)으로 준다.
  const gatewayError = text(xml, "errMsg")
  if (gatewayError) {
    throw new CustomsKrError(
      `customs API gateway error ${text(xml, "returnReasonCode")}: ${gatewayError}`
    )
  }
  const code = text(xml, "resultCode")
  if (code !== "00") {
    throw new CustomsKrError(
      `customs API result ${code ?? "missing"}: ${text(xml, "resultMsg") ?? "no message"}`
    )
  }

  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? []
  const imports: MonthlyImport[] = []
  for (const item of items) {
    const year = text(item, "year")
    if (year === "총계") continue
    const usd = Number(text(item, "impDlr"))
    const kg = Number(text(item, "impWgt"))
    if (!year || !/^\d{4}\.\d{2}$/.test(year)) {
      throw new CustomsKrError(`item year is not YYYY.MM: ${year}`)
    }
    if (!(Number.isFinite(usd) && usd >= 0 && Number.isFinite(kg) && kg >= 0)) {
      throw new CustomsKrError(`item ${year} has invalid impDlr/impWgt`)
    }
    imports.push({ month: `${year.replace(".", "-")}-01`, usd, kg })
  }
  return imports
}

async function fetchImports(
  hsCode: string,
  range: MonthRange,
  apiKey: string,
  fetchImpl: typeof fetch
): Promise<MonthlyImport[]> {
  const params = new URLSearchParams({
    strtYymm: range.from.replace("-", ""),
    endYymm: range.to.replace("-", ""),
    hsSgn: hsCode,
  })
  const response = await fetchImpl(
    `${CUSTOMS_KR_API}?serviceKey=${apiKey}&${params}`
  )
  const body = await response.text()
  if (!response.ok) {
    const reason = text(body, "errMsg") ?? "no error message"
    throw new CustomsKrError(
      `customs API ${hsCode} returned ${response.status}: ${reason}`
    )
  }
  return parseImports(body)
}

function unitValues(
  imports: readonly MonthlyImport[],
  minMonthlyKg: number
): MonthlyValue[] {
  const byMonth = new Map<string, { usd: number; kg: number }>()
  for (const { month, usd, kg } of imports) {
    const sum = byMonth.get(month) ?? { usd: 0, kg: 0 }
    byMonth.set(month, { usd: sum.usd + usd, kg: sum.kg + kg })
  }
  return [...byMonth.keys()].sort().flatMap((month) => {
    const { usd, kg } = byMonth.get(month)!
    return kg >= minMonthlyKg ? [{ month, value: usd / kg }] : []
  })
}

/** 오래된 달부터의 월 수입 단가(USD/kg). 기준선 미만이거나 수입이 없는 달은 빠진다. */
export async function fetchImportUnitValues(
  hsCode: string,
  range: MonthRange,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<MonthlyValue[]> {
  const minMonthlyKg = MIN_MONTHLY_IMPORT_KG[hsCode]
  if (minMonthlyKg === undefined) {
    throw new CustomsKrError(`no monthly import baseline for HS ${hsCode}`)
  }
  // 동시에 부르면 게이트웨이가 429로 막는다. 한 번에 하나씩 부른다.
  const imports: MonthlyImport[] = []
  for (const window of windows(range)) {
    imports.push(...(await fetchImports(hsCode, window, apiKey, fetchImpl)))
  }
  return unitValues(imports, minMonthlyKg)
}
