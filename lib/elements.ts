import type { Grade } from "@/db/schema"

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

export type CategoryGroup = { category: CategoryRef; elements: ElementCard[] }

export function groupByPrimaryCategory(
  elements: readonly ElementCard[]
): CategoryGroup[] {
  const groups = new Map<string, CategoryGroup>()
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

export function resourceHref(slug: string): string {
  return `/resources/${slug}`
}
