"use client"

import { useState } from "react"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"

import type { PricePoint } from "@/lib/prices/change-rate"
import {
  CHART_RANGES,
  chartRange,
  formatMonth,
  formatUsd,
  type ChartRange,
} from "@/lib/prices/format"

const compactUsd = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
})

export function PriceChart({
  points,
  unit,
}: {
  points: PricePoint[]
  unit: string | null
}) {
  const [range, setRange] = useState<ChartRange>("5y")
  const data = chartRange(points, range)
  const first = data[0]
  const last = data.at(-1)
  const trend =
    first && last && last.value < first.value ? "var(--down)" : "var(--up)"
  const yearly = data.length > 36
  const ticks = yearly
    ? data.filter((p) => p.month.endsWith("-01-01")).map((p) => p.month)
    : undefined

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <figcaption className="text-sm text-muted-foreground">
          월평균 가격{unit && ` ($/${unit})`}
        </figcaption>
        <SegmentedControl
          aria-label="차트 기간"
          value={range}
          onValueChange={(next) => next && setRange(next as ChartRange)}
          className="relative isolate inline-flex rounded-2xl bg-muted p-[3px] text-sm"
        >
          <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-2xl bg-background shadow-sm transition-all duration-200 not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-input/30" />
          {CHART_RANGES.map((r) => (
            <SegmentedControlItem
              key={r.key}
              value={r.key}
              className="rounded-2xl px-3 py-1 font-medium text-foreground/60 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:text-muted-foreground data-checked:text-foreground dark:data-checked:text-foreground"
            >
              {r.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <LineChart
        responsive
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        style={{ width: "100%", height: 240 }}
      >
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="month"
          ticks={ticks}
          tickFormatter={(m: string) =>
            yearly ? m.slice(0, 4) : `${m.slice(2, 4)}.${m.slice(5, 7)}`
          }
          minTickGap={24}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
        />
        <YAxis
          domain={["auto", "auto"]}
          tickFormatter={(v: number) => `$${compactUsd.format(v)}`}
          width={52}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
        />
        <Tooltip
          content={ChartTooltip}
          cursor={{ stroke: "var(--muted-foreground)" }}
        />
        <Line
          type="linear"
          dataKey="value"
          stroke={trend}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </figure>
  )
}

function ChartTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as PricePoint | undefined
  if (!active || !point) return null
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-sm">
      <div className="text-muted-foreground">{formatMonth(point.month)}</div>
      <div className="font-medium tabular-nums">{formatUsd(point.value)}</div>
    </div>
  )
}
