import { cn } from "cn"

import type { PriceHistory } from "@/db/queries/prices"
import type { ResourceDetail } from "@/db/queries/resources"
import { CHANGE_PERIODS } from "@/lib/prices/change-rate"
import {
  formatChange,
  formatMonth,
  formatUsd,
  priceBasis,
} from "@/lib/prices/format"
import { changeTone, type HeatTone } from "@/lib/prices/heatmap"

import { PriceChart } from "./price-chart"

export const TONE_TEXT: Record<HeatTone, string> = {
  up: "text-up",
  down: "text-down",
  flat: "text-muted-foreground",
  none: "text-muted-foreground",
}

export function PriceSection({
  resource,
  prices,
}: {
  resource: ResourceDetail
  prices: PriceHistory
}) {
  const { latest, rates } = prices.summary
  if (!latest) return null
  const kgPrice = resource.kgPerUnit && latest.value / resource.kgPerUnit
  const basis = priceBasis(prices.source)

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2">
        {CHANGE_PERIODS.map(({ key, label }) => {
          const rate = rates[key]
          return (
            <div
              key={key}
              className="flex flex-col gap-0.5 rounded-lg border bg-card px-3 py-2"
            >
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd
                className={cn(
                  "text-lg font-semibold tabular-nums",
                  TONE_TEXT[changeTone(rate)]
                )}
              >
                {rate === null ? (
                  <>
                    <span aria-hidden>—</span>
                    <span className="sr-only">비교할 가격 없음</span>
                  </>
                ) : (
                  formatChange(rate)
                )}
              </dd>
            </div>
          )
        })}
      </dl>

      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">
          {resource.proxyLabel ?? resource.benchmarkLabel ?? "월 가격"}
        </dt>
        <dd>
          <span className="text-lg font-semibold tabular-nums">
            {formatUsd(latest.value)}
          </span>
          {resource.tradeUnit && (
            <span className="text-muted-foreground">
              {" "}
              /{resource.tradeUnit}
            </span>
          )}
        </dd>
        {kgPrice && (
          <>
            <dt className="text-muted-foreground">kg당</dt>
            <dd>
              <span className="tabular-nums">{formatUsd(kgPrice)}</span>
              <span className="text-muted-foreground"> /kg</span>
            </dd>
          </>
        )}
        <dt className="text-muted-foreground">기준</dt>
        <dd>
          {formatMonth(latest.month)} {basis}
        </dd>
      </dl>

      <PriceChart
        points={prices.points}
        unit={resource.tradeUnit}
        basis={basis}
      />
    </div>
  )
}
