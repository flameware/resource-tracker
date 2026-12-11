"use client"

import { useActionState } from "react"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
  type ListData,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import {
  saveManualPriceAction,
  type ManualPriceState,
} from "@/app/admin/prices/actions"
import { Button } from "@/components/ui/button"
import type { PriceResource } from "@/db/admin/prices"
import { formatUsd } from "@/lib/prices/format"

import { controlClass, fieldClass } from "./form-styles"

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
  const [state, action, pending] = useActionState<ManualPriceState, FormData>(
    saveManualPriceAction,
    {}
  )
  const groups = [
    {
      label: "B등급(손 입력)",
      options: resources.filter((r) => r.grade === "B").map(option),
    },
    {
      label: "그 밖의 자원",
      options: resources.filter((r) => r.grade !== "B").map(option),
    },
  ]
  const items: ListData = groups.map((g) => ({
    type: "group",
    label: g.label,
    items: g.options,
  }))
  const fields = "fields" in state ? state.fields : undefined
  const confirming = state.status === "confirm_overwrite"

  return (
    <form
      action={action}
      // 결과마다 다시 마운트해 오류·덮어쓰기 확인 때 입력값을 되살린다.
      key={JSON.stringify(state)}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field name="resourceId" className={fieldClass}>
        <FieldLabel className="font-medium">자원</FieldLabel>
        <Select
          items={items}
          required
          placeholder="자원 선택"
          defaultValue={fields?.resourceId || null}
        >
          <SelectTrigger
            className={`${controlClass} flex items-center justify-between gap-2 text-left`}
          >
            <SelectValue />
            <ChevronDownIcon aria-hidden="true" className="size-4 opacity-60" />
          </SelectTrigger>
          <SelectContent className="max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-md">
            {groups.map((group) => (
              <SelectGroup key={group.label}>
                <SelectGroupLabel className="px-2 py-1 text-xs text-muted-foreground">
                  {group.label}
                </SelectGroupLabel>
                {group.options.map((o) => (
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
              </SelectGroup>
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
          defaultValue={fields?.month}
          className={controlClass}
        />
      </Field>
      <Field name="value" className={fieldClass}>
        <FieldLabel className="font-medium">값(USD)</FieldLabel>
        <Input
          inputMode="decimal"
          required
          autoComplete="off"
          defaultValue={fields?.value}
          className={controlClass}
        />
        <FieldDescription className="text-xs text-muted-foreground">
          자원의 거래 단위당 월평균
        </FieldDescription>
      </Field>
      <Field name="source" className={fieldClass}>
        <FieldLabel className="font-medium">출처</FieldLabel>
        <Input
          required
          autoComplete="off"
          defaultValue={fields?.source}
          className={controlClass}
        />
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
          role={state.status === "saved" ? "status" : "alert"}
          className={
            state.status === "saved"
              ? "text-sm text-muted-foreground"
              : "text-sm text-destructive"
          }
        >
          {state.status ? state.message : null}
          {confirming ? ` 기존 값: ${describe(state.existing)}` : null}
        </p>
      </div>
    </form>
  )
}

function describe(existing: {
  value: number | null
  status: string
  inputMethod: string
  source: string
}): string {
  const value = existing.value === null ? "빈 값" : formatUsd(existing.value)
  const method = existing.inputMethod === "manual" ? "수동" : "자동"
  const status = existing.status === "held" ? "보류" : "확정"
  return `${value} (${method}·${status}, 출처 ${existing.source})`
}
