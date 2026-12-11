"use client"

import { updateIndustryAction } from "@/app/admin/exposures/actions"
import type { AdminIndustry } from "@/db/admin/industries"

import { useFormAction } from "../use-form-action"
import { FormMessage, SubmitButton, TextAreaField, TextField } from "./controls"

export function IndustryRow({ industry }: { industry: AdminIndustry }) {
  const { state, onSubmit, pending } = useFormAction(updateIndustryAction)
  return (
    <li className="border-b pb-3">
      <form
        onSubmit={onSubmit}
        className="grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-start"
      >
        <input type="hidden" name="id" value={industry.id} />
        <TextField
          name="nameKo"
          label={`이름 (${industry.slug})`}
          defaultValue={industry.nameKo}
          required
        />
        <TextAreaField
          name="description"
          label="설명"
          defaultValue={industry.description ?? ""}
        />
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton pending={pending} variant="outline">
            저장
          </SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </li>
  )
}
