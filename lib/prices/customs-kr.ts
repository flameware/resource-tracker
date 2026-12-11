/**
 * 한국 관세청 품목별·국가별 수입 실적(공공데이터포털 "관세청_품목별 국가별 수출입실적(GW)")으로 낸 3개월 수입 단가.
 *
 * - 국가 코드(`cntyCd`) 없이 부르면 모든 나라의 행이 한 번에 온다. M월 값은 M-2~M월의 나라를 모두 합쳐
 *   Σ수입금액(USD, CIF) ÷ Σ수입량(kg)을 낸다. 한두 건이 한 달 값을 좌우하지 않도록 3개월을 합친다.
 * - 한 요청의 조회 기간은 1년 이내다.
 * - 서비스 키는 공공데이터포털이 준 Encoding 키를 그대로 주소에 붙인다(다시 인코딩하면 30 오류). 키가 주소에
 *   실리므로 에러 메시지에는 주소를 넣지 않는다.
 */
import { addMonths, splitRange, type MonthRange } from "./months"
import type { MonthlyValue } from "./observations"

export const CUSTOMS_KR_API =
  "https://apis.data.go.kr/1220000/nitemtrade/getNitemtradeList"

/**
 * HS 코드 → 3개월 수입량 기준선(kg). 3개월 수입량 합이 이보다 적으면 소량 샘플 단가라 값을 내지 않는다.
 * 2017-01~2026-11의 3개월 합계(모든 나라 합)를 보고 "단가가 튀는 소량 구간만 걸러지는" 값으로 정했다.
 */
export const MIN_IMPORT_KG: Readonly<Record<string, number>> = {
  // 갈륨: 22kg 이하 구간은 kg당 570~7,800달러로 흩어진다. 80kg 이상은 이웃 달과 이어진다.
  "8112923000": 50,
  // 마그네슘 괴: 3개월 최소 약 2,360t이고 단가가 고르다. 끊긴 구간의 극소량만 거르는 안전선이다.
  "8104110000": 30_000,
  // 로듐: 3개월 158kg 이상이고 모든 달 단가가 시세와 맞는다. 극소량만 거른다.
  "7110310000": 30,
  // 텅스텐산염(APT): 3개월 최소 약 1t이고 단가가 고르다. 월 100kg 미만 달의 튀는 단가는 3개월 합계로 묻힌다.
  "2841800000": 300,
  // 금속 영구자석: 3개월 최소 약 750t이고 단가가 고르다.
  "8505119000": 30_000,
  // 인듐: 3개월 최소 약 11.6t이고 단가가 고르다.
  "8112925000": 1_500,
  // 안티모니: 3개월 최소 약 190t이고 단가가 고르다.
  "8110100000": 3_000,
  // 니오븀: 240kg 이하 구간은 kg당 140~480달러로 흩어진다(물량 있는 구간은 대개 70~120달러).
  // 2022년 1~11월이 이 구간이라 빈다.
  "8112926000": 300,
  // 게르마늄: 60kg 미만 구간은 kg당 380~16,000달러로 흩어진다. 남는 구간이 2018·2019·2022·2024·2025년뿐이다.
  "8112921000": 60,
}

export class CustomsKrError extends Error {
  override name = "CustomsKrError"
}

type MonthlyImport = { month: string; usd: number; kg: number }

const MAX_REQUEST_MONTHS = 12

function tagValue(xml: string, tag: string): string | undefined {
  return new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1]
}

function parseImports(xml: string): MonthlyImport[] {
  // 키 오류 등은 게이트웨이가 다른 모양(OpenAPI_ServiceResponse)으로 준다.
  const gatewayError = tagValue(xml, "errMsg")
  if (gatewayError) {
    throw new CustomsKrError(
      `customs API gateway error ${tagValue(xml, "returnReasonCode")}: ${gatewayError}`
    )
  }
  const code = tagValue(xml, "resultCode")
  if (code !== "00") {
    throw new CustomsKrError(
      `customs API result ${code ?? "missing"}: ${tagValue(xml, "resultMsg") ?? "no message"}`
    )
  }

  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? []
  const imports: MonthlyImport[] = []
  for (const item of items) {
    const year = tagValue(item, "year")
    if (year === "총계") continue
    const usd = Number(tagValue(item, "impDlr"))
    const kg = Number(tagValue(item, "impWgt"))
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
    const reason = tagValue(body, "errMsg") ?? "no error message"
    throw new CustomsKrError(
      `customs API ${hsCode} returned ${response.status}: ${reason}`
    )
  }
  return parseImports(body)
}

export type ImportUnitValues = {
  /**
   * 오래된 달부터의 3개월 수입 단가(USD/kg). M월 값은 M-2~M월 Σ수입금액 ÷ Σ수입량이다. 세 달 수입량 합이
   * 기준선 미만이거나 수입이 없는 달은 빠진다.
   */
  values: MonthlyValue[]
}

// 3개월 합계라 M월 값에는 M-2월부터의 수입이 든다.
const WINDOW_MONTHS = 3

function unitValues(
  imports: readonly MonthlyImport[],
  range: MonthRange,
  minKg: number
): ImportUnitValues {
  const byMonth = new Map<string, { usd: number; kg: number }>()
  for (const { month, usd, kg } of imports) {
    const sum = byMonth.get(month) ?? { usd: 0, kg: 0 }
    byMonth.set(month, { usd: sum.usd + usd, kg: sum.kg + kg })
  }
  const values: MonthlyValue[] = []
  for (const { from } of splitRange(range, 1)) {
    let usd = 0
    let kg = 0
    for (let back = 0; back < WINDOW_MONTHS; back++) {
      const sum = byMonth.get(`${addMonths(from, -back)}-01`)
      usd += sum?.usd ?? 0
      kg += sum?.kg ?? 0
    }
    if (kg > 0 && kg >= minKg)
      values.push({ month: `${from}-01`, value: usd / kg })
  }
  return { values }
}

/**
 * 관세청은 매월 15일쯤 정정·취하를 반영해 전월 자료를 고친다. M월 값은 정정이 한 번 지난 M+1월 16일(KST)부터 낸다.
 * 지금 공개된 마지막 달(`YYYY-MM`).
 */
export function lastPublishedMonth(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  const back = kst.getUTCDate() >= 16 ? 1 : 2
  return addMonths(kst.toISOString().slice(0, 7), -back)
}

export async function fetchImportUnitValues(
  hsCode: string,
  range: MonthRange,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<ImportUnitValues> {
  const minKg = MIN_IMPORT_KG[hsCode]
  if (minKg === undefined) {
    throw new CustomsKrError(`no import baseline for HS ${hsCode}`)
  }
  const fetched = {
    from: addMonths(range.from, 1 - WINDOW_MONTHS),
    to: range.to,
  }
  // 동시에 부르면 게이트웨이가 429로 막는다. 한 번에 하나씩 부른다.
  const imports: MonthlyImport[] = []
  for (const request of splitRange(fetched, MAX_REQUEST_MONTHS)) {
    imports.push(...(await fetchImports(hsCode, request, apiKey, fetchImpl)))
  }
  return unitValues(imports, range, minKg)
}
