import { and, eq, inArray } from "drizzle-orm"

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
 * 출처가 갱신일을 밝히지 않아 매번 기간 전체를 다시 받아 정정된 자동 값을 덮어쓴다. 정정으로 수입량이 기준선
 * 미만이 된 달은 그 자동 값을 지운다. 수입 단가는 원래 출렁이므로 50% 급변 보류를 쓰지 않는다.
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
  const belowBaseline: { resourceId: number; months: string[] }[] = []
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
    belowBaseline.push({ resourceId: r.id, months: fetched.belowBaseline })
  }

  const removed = await removeAutoPrices(belowBaseline, db)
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

async function removeAutoPrices(
  targets: readonly { resourceId: number; months: string[] }[],
  db: Db
) {
  let count = 0
  const shown = new Set<number>()
  for (const { resourceId, months } of targets) {
    if (months.length === 0) continue
    const rows = await db
      .delete(schema.prices)
      .where(
        and(
          eq(schema.prices.resourceId, resourceId),
          inArray(schema.prices.month, months),
          eq(schema.prices.inputMethod, "auto")
        )
      )
      .returning({ status: schema.prices.status })
    count += rows.length
    if (rows.some((r) => r.status === "confirmed")) shown.add(resourceId)
  }
  return { count, shownResourceIds: [...shown] }
}
