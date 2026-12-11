"use client"

import { cn } from "cn"

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"
import {
  CHANGE_PERIODS,
  periodLabel,
  type ChangePeriod,
} from "@/lib/prices/change-rate"
import { HEAT_SCALES } from "@/lib/prices/heatmap"

export function PeriodPicker({
  period,
  onPeriodChange,
}: {
  period: ChangePeriod
  onPeriodChange: (period: ChangePeriod) => void
}) {
  return (
    <SegmentedControl
      aria-label="변동률 기간"
      value={period}
      onValueChange={(next) => next && onPeriodChange(next as ChangePeriod)}
    >
      {CHANGE_PERIODS.map((p) => (
        <SegmentedControlItem key={p.key} value={p.key}>
          {p.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

export function HeatLegend({ period }: { period: ChangePeriod }) {
  const [mid, high] = HEAT_SCALES[period].map((t) => Math.round(t * 100))
  const steps = [
    { label: `−${high}% 이하`, className: "bg-heat-down-3" },
    { label: `−${mid}~${high}%`, className: "bg-heat-down-2" },
    { label: `−${mid}% 미만`, className: "bg-heat-down-1" },
    { label: "변동률 없음", className: "border bg-card text-muted-foreground" },
    { label: `+${mid}% 미만`, className: "bg-heat-up-1" },
    { label: `+${mid}~${high}%`, className: "bg-heat-up-2" },
    { label: `+${high}% 이상`, className: "bg-heat-up-3" },
  ]

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
      <span className="text-muted-foreground">
        {periodLabel(period)} 변동률 (최신 확정 월 기준)
      </span>
      <ul aria-label="색 범례" className="flex flex-wrap gap-1">
        {steps.map((step) => (
          <li
            key={step.label}
            className={cn(
              "rounded-sm px-1.5 py-0.5 text-foreground tabular-nums",
              step.className
            )}
          >
            {step.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
