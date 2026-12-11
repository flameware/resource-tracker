import { cn } from "cn"

import type { Rates } from "@/lib/elements"
import type { ChangePeriod } from "@/lib/prices/change-rate"
import { formatChange } from "@/lib/prices/format"
import { heatStep } from "@/lib/prices/heatmap"

// 칠한 칸은 hover에도 제 색을 지키고 테두리만 바뀐다.
const HEAT_FILL: Record<"up" | "down", Record<1 | 2 | 3, string>> = {
  up: {
    1: "bg-heat-up-1 hover:bg-heat-up-1",
    2: "bg-heat-up-2 hover:bg-heat-up-2",
    3: "bg-heat-up-3 hover:bg-heat-up-3",
  },
  down: {
    1: "bg-heat-down-1 hover:bg-heat-down-1",
    2: "bg-heat-down-2 hover:bg-heat-down-2",
    3: "bg-heat-down-3 hover:bg-heat-down-3",
  },
}

export function heatCell(rates: Rates | null, period: ChangePeriod) {
  if (!rates) return { step: null, rate: null, fill: null }
  const rate = rates[period]
  const step = heatStep(rate, period)
  const fill = step.level === 0 ? null : HEAT_FILL[step.tone][step.level]
  return {
    step,
    rate,
    fill: fill && cn(fill, "border-transparent text-foreground"),
  }
}

export function RateText({
  rate,
  className,
}: {
  rate: number | null
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn("tabular-nums", className)}
      data-slot="change-rate"
    >
      {rate === null ? null : formatChange(rate)}
    </span>
  )
}
