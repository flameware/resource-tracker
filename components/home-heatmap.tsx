"use client"

import { useState } from "react"

import { HeatLegend, PeriodPicker } from "@/components/heat-controls"
import { CategoryList, PeriodicTable } from "@/components/periodic-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { groupByPrimaryCategory, type HeatElement } from "@/lib/elements"
import type { ChangePeriod } from "@/lib/prices/change-rate"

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
        <PeriodPicker period={period} onPeriodChange={setPeriod} />
      </div>
      <HeatLegend period={period} />
      <TabsContent value="table" className="pt-2">
        <PeriodicTable elements={elements} period={period} />
      </TabsContent>
      <TabsContent value="categories" className="pt-2">
        <CategoryList groups={groups} period={period} />
      </TabsContent>
    </Tabs>
  )
}
