import type { Grade } from "@/db/schema"
import {
  periodLabel,
  type ChangePeriod,
  type ChangeSummary,
} from "@/lib/prices/change-rate"
import { formatChange } from "@/lib/prices/format"

export type CategoryRef = { slug: string; nameKo: string; sortOrder: number }

export type ElementCard = {
  slug: string
  symbol: string
  nameKo: string
  atomicNumber: number
  gridRow: number
  gridCol: number
  grade: Grade
  primaryCategory: CategoryRef
}

export type Rates = ChangeSummary["rates"]

/** 홈 히트맵의 칸. C등급은 변동률을 쓰지 않으므로 rates가 null이다. */
export type HeatElement = ElementCard & { rates: Rates | null }

export type CategoryGroup<T extends ElementCard = ElementCard> = {
  category: CategoryRef
  elements: T[]
}

const NO_RATES: Rates = { "1m": null, "1y": null, "5y": null }

export function withRates<T extends { slug: string; grade: Grade }>(
  resources: readonly T[],
  rates: ReadonlyMap<string, Rates>
): (T & { rates: Rates | null })[] {
  return resources.map((resource) => ({
    ...resource,
    rates:
      resource.grade === "C" ? null : (rates.get(resource.slug) ?? NO_RATES),
  }))
}

export function groupByPrimaryCategory<T extends ElementCard>(
  elements: readonly T[]
): CategoryGroup<T>[] {
  const groups = new Map<string, CategoryGroup<T>>()
  for (const element of elements) {
    const { slug } = element.primaryCategory
    let group = groups.get(slug)
    if (!group) {
      group = { category: element.primaryCategory, elements: [] }
      groups.set(slug, group)
    }
    group.elements.push(element)
  }
  const sorted = [...groups.values()].sort(
    (a, b) => a.category.sortOrder - b.category.sortOrder
  )
  for (const group of sorted) {
    group.elements.sort((a, b) => a.atomicNumber - b.atomicNumber)
  }
  return sorted
}

export function elementLabel(element: ElementCard): string {
  return `${element.nameKo} ${element.symbol}, 원자번호 ${element.atomicNumber}, ${element.grade}등급`
}

export function heatLabel(element: HeatElement, period: ChangePeriod): string {
  return withRateLabel(elementLabel(element), element.rates, period)
}

export function withRateLabel(
  base: string,
  rates: Rates | null,
  period: ChangePeriod
): string {
  if (!rates) return base
  const rate = rates[period]
  return `${base}, ${periodLabel(period)} ${rate === null ? "변동률 없음" : formatChange(rate)}`
}

export function resourceHref(slug: string): string {
  return `/resources/${slug}`
}
