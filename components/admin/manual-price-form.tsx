"use client"

import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import { saveManualPriceAction } from "@/app/admin/prices/actions"
import { Button } from "@/components/ui/button"
import type { PriceResource } from "@/db/admin/prices"

import { controlClass, fieldClass } from "./form-styles"
import { useFormAction } from "./use-form-action"

type Option = { value: string; label: string }

function option(resource: PriceResource): Option {
  const unit = resource.tradeUnit ?? "거래 단위 미정"
  return { value: String(resource.id), label: `${resource.nameKo} (${unit})` }
}

export function ManualPriceForm({
  resources,
}: {
  resources: readonly PriceResource[]
}) {
  const { state, onSubmit, pending, formRef } = useFormAction(
    saveManualPriceAction,
    true
  )
  const options = resources.map(option)
  const confirming = state.status === "confirm"

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field name="resourceId" className={fieldClass}>
        <FieldLabel className="font-medium">자원</FieldLabel>
        <Select items={options} required placeholder="자원 선택">
          <SelectTrigger
            className={`${controlClass} flex items-center justify-between gap-2 text-left`}
          >
            <SelectValue />
            <ChevronDownIcon aria-hidden="true" className="size-4 opacity-60" />
          </SelectTrigger>
          <SelectContent className="max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-md">
            {options.map((o) => (
              <SelectItem
                key={o.value}
                value={o.value}
                className="flex cursor-default items-center justify-between gap-2 rounded-lg px-2 py-1.5 outline-none data-highlighted:bg-muted"
              >
                {o.label}
                <SelectItemIndicator>
                  <CheckIcon aria-hidden="true" className="size-4" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field name="month" className={fieldClass}>
        <FieldLabel className="font-medium">연월</FieldLabel>
        <Input
          type="month"
          required
          placeholder="2026-11"
          className={controlClass}
        />
      </Field>
      <Field name="value" className={fieldClass}>
        <FieldLabel className="font-medium">값(USD)</FieldLabel>
        <Input
          inputMode="decimal"
          required
          autoComplete="off"
          className={controlClass}
        />
        <FieldDescription className="text-xs text-muted-foreground">
          자원의 거래 단위당 월평균
        </FieldDescription>
      </Field>
      <Field name="source" className={fieldClass}>
        <FieldLabel className="font-medium">출처</FieldLabel>
        <Input required autoComplete="off" className={controlClass} />
        <FieldDescription className="text-xs text-muted-foreground">
          보고서나 기사 이름
        </FieldDescription>
      </Field>

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
        {confirming ? (
          <>
            <Button
              type="submit"
              name="overwrite"
              value="1"
              variant="destructive"
              disabled={pending}
            >
              덮어쓰기
            </Button>
            <Button type="submit" variant="outline" disabled={pending}>
              저장
            </Button>
          </>
        ) : (
          <Button type="submit" disabled={pending}>
            {pending ? "저장 중…" : "저장"}
          </Button>
        )}
        <p
          role={state.status === "ok" ? "status" : "alert"}
          className={
            state.status === "ok"
              ? "text-sm text-muted-foreground"
              : "text-sm text-destructive"
          }
        >
          {state.status === "error"
            ? state.errors.join(" ")
            : state.status === "idle"
              ? null
              : state.message}
        </p>
      </div>
    </form>
  )
}
