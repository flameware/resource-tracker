import Link from "next/link"
import { cn } from "cn"

import {
  heatLabel,
  resourceHref,
  type CategoryGroup,
  type HeatElement,
} from "@/lib/elements"
import { GRID_COLS } from "@/lib/periodic-table"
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

function heatCell(element: HeatElement, period: ChangePeriod) {
  if (!element.rates) return { step: null, rate: null, fill: null }
  const rate = element.rates[period]
  const step = heatStep(rate, period)
  const fill = step.level === 0 ? null : HEAT_FILL[step.tone][step.level]
  return {
    step,
    rate,
    fill: fill && cn(fill, "border-transparent text-foreground"),
  }
}

export function PeriodicTable({
  elements,
  period,
}: {
  elements: readonly HeatElement[]
  period: ChangePeriod
}) {
  return (
    <div className="overflow-x-auto pb-2">
      <ol
        aria-label="주기율표"
        className="grid min-w-[60rem] gap-1"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLS}, minmax(3.25rem, 1fr))`,
          // 8행은 본표와 란타넘족·악티늄족 줄 사이의 빈 띠다.
          gridTemplateRows: "repeat(7, auto) 0.75rem repeat(2, auto)",
        }}
      >
        {elements.map((element) => (
          <li
            key={element.slug}
            style={{ gridRow: element.gridRow, gridColumn: element.gridCol }}
          >
            <ElementCell element={element} period={period} />
          </li>
        ))}
        <FBlockMarker row={6} label="57–71" />
        <FBlockMarker row={7} label="89–103" />
      </ol>
    </div>
  )
}

function ElementCell({
  element,
  period,
}: {
  element: HeatElement
  period: ChangePeriod
}) {
  const dimmed = element.grade === "C"
  const { step, rate, fill } = heatCell(element, period)
  return (
    <Link
      href={resourceHref(element.slug)}
      aria-label={heatLabel(element, period)}
      data-grade={element.grade}
      data-tone={step?.tone}
      data-level={step?.level}
      className={cn(
        "flex aspect-square flex-col justify-between rounded-md border bg-card p-1 text-card-foreground transition-colors outline-none hover:border-foreground/40 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        dimmed && "border-dashed bg-transparent text-muted-foreground",
        fill
      )}
    >
      <span
        className={cn(
          "text-[0.625rem] leading-none tabular-nums",
          !fill && "text-muted-foreground"
        )}
      >
        {element.atomicNumber}
      </span>
      <span className="text-center text-base leading-none font-semibold">
        {element.symbol}
      </span>
      <span className="truncate text-center text-[0.625rem] leading-tight">
        {element.nameKo}
      </span>
      <RateText
        rate={rate}
        className="h-2.5 text-center text-[0.625rem] leading-none font-medium"
      />
    </Link>
  )
}

function RateText({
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

function FBlockMarker({ row, label }: { row: number; label: string }) {
  return (
    <li
      aria-hidden
      style={{ gridRow: row, gridColumn: 3 }}
      className="flex aspect-square items-center justify-center text-[0.625rem] text-muted-foreground"
    >
      {label}
    </li>
  )
}

export function CategoryList({
  groups,
  period,
}: {
  groups: readonly CategoryGroup<HeatElement>[]
  period: ChangePeriod
}) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map(({ category, elements }) => (
        <section key={category.slug} aria-labelledby={`cat-${category.slug}`}>
          <h2
            id={`cat-${category.slug}`}
            className="mb-2 text-sm font-semibold"
          >
            {category.nameKo}{" "}
            <span className="font-normal text-muted-foreground">
              {elements.length}
            </span>
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-1">
            {elements.map((element) => {
              const { step, rate, fill } = heatCell(element, period)
              return (
                <li key={element.slug}>
                  <Link
                    href={resourceHref(element.slug)}
                    aria-label={heatLabel(element, period)}
                    data-grade={element.grade}
                    data-tone={step?.tone}
                    data-level={step?.level}
                    className={cn(
                      "flex items-center gap-2 rounded-md border bg-card px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      element.grade === "C" &&
                        "border-dashed bg-transparent text-muted-foreground",
                      fill
                    )}
                  >
                    <span className="w-7 text-center font-semibold">
                      {element.symbol}
                    </span>
                    <span className="truncate text-sm">{element.nameKo}</span>
                    <RateText
                      rate={rate}
                      className="ms-auto text-xs font-medium"
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
