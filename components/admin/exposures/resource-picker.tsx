"use client"

import { useRouter } from "next/navigation"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Select } from "@ui-sdk/react/select"

import type { ExposureResource } from "@/db/admin/exposures"

import { ChoiceContent, ChoiceTrigger } from "./controls"

export function ResourcePicker({
  resources,
  selected,
}: {
  resources: ExposureResource[]
  selected?: string
}) {
  const router = useRouter()
  const choices = resources.map((r) => ({
    value: r.slug,
    label:
      r.draftCount > 0
        ? `${r.nameKo} · 노출 ${r.exposureCount} (초안 ${r.draftCount})`
        : `${r.nameKo} · 노출 ${r.exposureCount}`,
  }))

  return (
    <Field className="flex max-w-md flex-col gap-1.5 text-sm">
      <FieldLabel className="font-medium">자원</FieldLabel>
      <Select
        value={selected ?? null}
        placeholder="자원 고르기"
        onValueChange={(slug) => {
          if (typeof slug === "string")
            router.push(`/admin/exposures?resource=${encodeURIComponent(slug)}`)
        }}
      >
        <ChoiceTrigger />
        <ChoiceContent choices={choices} />
      </Select>
    </Field>
  )
}
