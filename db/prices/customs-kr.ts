import { eq } from "drizzle-orm"

import {
  CustomsKrError,
  fetchImportUnitValues,
  type MonthRange,
} from "@/lib/prices/customs-kr"
import type { MonthlyValue } from "@/lib/prices/observations"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import {
  applyPrices,
  inTradeUnit,
  type ApplyResult,
  type PriceObservation,
} from "./apply-prices"
import type { FetchRun } from "./fetch-log"

// 과거 적재는 이 에러면 관세청만 건너뛰고 다른 출처를 계속한다.
export class CustomsKrKeyMissingError extends CustomsKrError {
  override name = "CustomsKrKeyMissingError"
  constructor() {
    super("DATA_GO_KR_SERVICE_KEY is not set; customs_kr skipped")
  }
}

export type CustomsKrImportOptions = {
  apiKey: string | undefined
  months: MonthRange
  fetch?: typeof fetch
}

/**
 * 관세청에 연결된 자원의 기간 안 월 수입 단가를 넣는다. 출처가 갱신일을 밝히지 않아 매번 기간 전체를 다시 받아
 * 정정된 자동 값을 덮어쓴다. 기준선 미만이라 값이 없는 달은 건드리지 않는다.
 *
 * 수입 단가는 물량과 품위에 따라 달마다 크게 출렁이므로 50% 급변 보류를 쓰지 않는다. 소량 샘플 달은
 * 수입량 기준선이 거른다.
 */
export async function importCustomsKr(
  options: CustomsKrImportOptions,
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const { apiKey, months } = options
  if (!apiKey) throw new CustomsKrKeyMissingError()

  const linked = await db
    .select({
      id: schema.resources.id,
      series: schema.resources.priceSeries,
      divisor: schema.resources.priceDivisor,
    })
    .from(schema.resources)
    .where(eq(schema.resources.priceSource, "customs_kr"))

  // 네오디뮴·프라세오디뮴처럼 같은 HS 코드를 쓰는 자원은 한 번만 받는다.
  const bySeries = new Map<string, MonthlyValue[]>()
  const observations: PriceObservation[] = []
  for (const r of linked) {
    let values = bySeries.get(r.series!)
    if (!values) {
      values = await fetchImportUnitValues(
        r.series!,
        months,
        apiKey,
        options.fetch
      )
      bySeries.set(r.series!, values)
    }
    for (const { month, value } of values) {
      observations.push({
        resourceId: r.id,
        month,
        value: inTradeUnit(value, r.divisor),
      })
    }
  }

  const result = await applyPrices(
    observations,
    { source: "customs_kr", holdLargeMoves: false },
    db
  )
  return {
    sourceUpdatedOn: null,
    result,
    message: `months ${months.from}..${months.to}`,
  }
}
