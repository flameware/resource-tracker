import { and, eq, gte, notInArray } from "drizzle-orm"

import {
  fetchImportUnitValues,
  type ImportUnitValues,
} from "@/lib/prices/customs-kr"
import type { MonthRange } from "@/lib/prices/months"

import { getDb, type Db } from "../index"
import * as schema from "../schema"
import {
  applyPrices,
  linkedResources,
  observationsOf,
  type ApplyResult,
  type PriceObservation,
} from "./apply-prices"
import { SourceKeyMissingError, type FetchRun } from "./fetch-log"

export type CustomsKrImportOptions = {
  apiKey: string | undefined
  months: MonthRange
  fetch?: typeof fetch
}

/**
 * 출처가 갱신일을 밝히지 않아 매번 기간 전체를 3개월 합계로 다시 계산해 자동 값을 덮어쓴다. 기간 첫 달 이후의 자동
 * 값 중 새 계산에 없는 달(정정으로 기준선 미만이 됐거나, 기간 끝 뒤라 아직 공개되지 않은 달)은 지운다.
 * 수입 단가는 원래 출렁이므로 50% 급변 보류를 쓰지 않는다.
 */
export async function importCustomsKr(
  options: CustomsKrImportOptions,
  db: Db = getDb()
): Promise<FetchRun & { result: ApplyResult }> {
  const { apiKey, months } = options
  if (!apiKey) {
    throw new SourceKeyMissingError("DATA_GO_KR_SERVICE_KEY", "customs_kr")
  }

  const linked = await linkedResources("customs_kr", db)
  // 네오디뮴·프라세오디뮴처럼 같은 HS 코드를 쓰는 자원은 한 번만 받는다.
  const bySeries = new Map<string, ImportUnitValues>()
  const observations: PriceObservation[] = []
  const kept: { resourceId: number; months: string[] }[] = []
  for (const r of linked) {
    let fetched = bySeries.get(r.series)
    if (!fetched) {
      fetched = await fetchImportUnitValues(
        r.series,
        months,
        apiKey,
        options.fetch
      )
      bySeries.set(r.series, fetched)
    }
    observations.push(...observationsOf(r, fetched.values))
    kept.push({ resourceId: r.id, months: fetched.values.map((v) => v.month) })
  }

  const removed = await removeAutoPricesExcept(kept, `${months.from}-01`, db)
  const result = await applyPrices(
    observations,
    { source: "customs_kr", holdLargeMoves: false },
    db
  )
  result.revised += removed.count
  result.changedResourceIds = [
    ...new Set([...result.changedResourceIds, ...removed.shownResourceIds]),
  ]
  return {
    sourceUpdatedOn: null,
    result,
    message: `months ${months.from}..${months.to}`,
  }
}

async function removeAutoPricesExcept(
  targets: readonly { resourceId: number; months: string[] }[],
  fromMonth: string,
  db: Db
) {
  let count = 0
  const shown = new Set<number>()
  for (const { resourceId, months } of targets) {
    const rows = await db
      .delete(schema.prices)
      .where(
        and(
          eq(schema.prices.resourceId, resourceId),
          gte(schema.prices.month, fromMonth),
          months.length ? notInArray(schema.prices.month, months) : undefined,
          eq(schema.prices.inputMethod, "auto")
        )
      )
      .returning({ status: schema.prices.status })
    count += rows.length
    if (rows.some((r) => r.status === "confirmed")) shown.add(resourceId)
  }
  return { count, shownResourceIds: [...shown] }
}
