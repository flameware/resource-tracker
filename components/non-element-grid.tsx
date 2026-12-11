import Link from "next/link"
import { cn } from "cn"

import { heatCell, RateText } from "@/components/heat-cell"
import { resourceHref } from "@/lib/elements"
import { nonElementHeatLabel, type NonElementGroup } from "@/lib/non-elements"
import type { ChangePeriod } from "@/lib/prices/change-rate"

export function NonElementGrid({
  groups,
  period,
}: {
  groups: readonly NonElementGroup[]
  period: ChangePeriod
}) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map(({ category, resources }) => (
        <section key={category.slug} aria-labelledby={`cat-${category.slug}`}>
          <h2
            id={`cat-${category.slug}`}
            className="mb-2 text-sm font-semibold"
          >
            {category.nameKo}{" "}
            <span className="font-normal text-muted-foreground">
              {resources.length}
            </span>
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-1">
            {resources.map((resource) => {
              const { step, rate, fill } = heatCell(resource.rates, period)
              return (
                <li key={resource.slug}>
                  <Link
                    href={resourceHref(resource.slug)}
                    aria-label={nonElementHeatLabel(resource, period)}
                    data-grade={resource.grade}
                    data-tone={step?.tone}
                    data-level={step?.level}
                    className={cn(
                      "flex h-full flex-col justify-between gap-2 rounded-md border bg-card p-2 text-card-foreground transition-colors outline-none hover:border-foreground/40 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      resource.grade === "C" &&
                        "border-dashed bg-transparent text-muted-foreground",
                      fill
                    )}
                  >
                    <span className="flex flex-col">
                      <span className="text-base leading-tight font-semibold">
                        {resource.nameKo}
                      </span>
                      <span
                        className={cn(
                          "truncate text-xs",
                          !fill && "text-muted-foreground"
                        )}
                      >
                        {resource.nameEn}
                      </span>
                    </span>
                    <RateText rate={rate} className="h-4 text-sm font-medium" />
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
