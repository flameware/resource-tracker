import type { Grade } from "@/db/schema"
import type { ChangePeriod } from "@/lib/prices/change-rate"

import { withRateLabel, type CategoryRef, type Rates } from "./elements"

export const NON_ELEMENTS_PATH = "/non-elements"

export type NonElementCard = {
  slug: string
  nameKo: string
  nameEn: string
  grade: Grade
  primaryCategory: CategoryRef
}

export type HeatNonElement = NonElementCard & { rates: Rates | null }

export type NonElementGroup = {
  category: CategoryRef
  resources: HeatNonElement[]
}

// 카테고리 안의 자원은 받은 순서(시드 순서)를 지킨다.
export function groupNonElements(
  resources: readonly HeatNonElement[]
): NonElementGroup[] {
  const groups = new Map<string, NonElementGroup>()
  for (const resource of resources) {
    const { slug } = resource.primaryCategory
    let group = groups.get(slug)
    if (!group) {
      group = { category: resource.primaryCategory, resources: [] }
      groups.set(slug, group)
    }
    group.resources.push(resource)
  }
  return [...groups.values()].sort(
    (a, b) => a.category.sortOrder - b.category.sortOrder
  )
}

export function nonElementHeatLabel(
  resource: HeatNonElement,
  period: ChangePeriod
): string {
  return withRateLabel(
    `${resource.nameKo}, ${resource.grade}등급`,
    resource.rates,
    period
  )
}
