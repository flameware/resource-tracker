"use client"

import { useState } from "react"
import { cn } from "cn"

import { CategoryList, PeriodicTable } from "@/components/periodic-table"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { groupByPrimaryCategory, type HeatElement } from "@/lib/elements"
import { CHANGE_PERIODS, type ChangePeriod } from "@/lib/prices/change-rate"
import { HEAT_SCALES } from "@/lib/prices/heatmap"

export function HomeHeatmap({
  elements,
}: {
  elements: readonly HeatElement[]
}) {
  const [period, setPeriod] = useState<ChangePeriod>("1y")
  const groups = groupByPrimaryCategory(elements)

  return (
    <Tabs defaultValue="table">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList aria-label="보기 방식">
          <TabsTrigger value="table">주기율표</TabsTrigger>
          <TabsTrigger value="categories">카테고리별</TabsTrigger>
        </TabsList>
        <SegmentedControl
          aria-label="변동률 기간"
          value={period}
          onValueChange={(next) => next && setPeriod(next as ChangePeriod)}
        >
          {CHANGE_PERIODS.map((p) => (
            <SegmentedControlItem key={p.key} value={p.key}>
              {p.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <Legend period={period} />
      <TabsContent value="table" className="pt-2">
        <PeriodicTable elements={elements} period={period} />
      </TabsContent>
      <TabsContent value="categories" className="pt-2">
        <CategoryList groups={groups} period={period} />
      </TabsContent>
    </Tabs>
  )
}

function Legend({ period }: { period: ChangePeriod }) {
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
  const label = CHANGE_PERIODS.find((p) => p.key === period)!.label

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
      <span className="text-muted-foreground">
        {label} 변동률 (최신 확정 월 기준)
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
