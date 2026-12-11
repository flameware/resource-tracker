"use client"

import { useState } from "react"

import { HeatLegend, PeriodPicker } from "@/components/heat-controls"
import { NonElementGrid } from "@/components/non-element-grid"
import { groupNonElements, type HeatNonElement } from "@/lib/non-elements"
import type { ChangePeriod } from "@/lib/prices/change-rate"

export function NonElementHeatmap({
  resources,
}: {
  resources: readonly HeatNonElement[]
}) {
  const [period, setPeriod] = useState<ChangePeriod>("1y")

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <PeriodPicker period={period} onPeriodChange={setPeriod} />
      </div>
      <HeatLegend period={period} />
      <div className="pt-2">
        <NonElementGrid groups={groupNonElements(resources)} period={period} />
      </div>
    </div>
  )
}
