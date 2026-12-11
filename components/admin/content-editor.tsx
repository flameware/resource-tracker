"use client"

import { startTransition, useActionState, useRef, useState } from "react"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
} from "@ui-sdk/react/number-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { Textarea } from "@ui-sdk/react/textarea"
import { CheckIcon, ChevronDownIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { saveContent, type SaveContentState } from "@/app/admin/content/actions"
import { Button } from "@/components/ui/button"
import type { IndustryOption, ResourceContent } from "@/db/queries/content"

const NEW_INDUSTRY = "new"

type ProductionRow = {
  key: string
  countryCode: string
  share: number | null
  year: number | null
}

type UsageRow = {
  key: string
  industry: string | null
  newNameKo: string
  newSlug: string
  share: number | null
  year: number | null
}

const fieldClass = "flex flex-col gap-1.5 text-sm"
const controlClass =
  "h-9 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
const textareaClass =
  "min-h-24 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
const yearFormat = { useGrouping: false } as const

function defaultYear(rows: { year: number | null }[]): number {
  const years = rows.flatMap((r) => (r.year === null ? [] : [r.year]))
  return years.length > 0 ? Math.max(...years) : new Date().getFullYear() - 1
}

function ShareInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
}) {
  return (
    <NumberInput
      value={value}
      onValueChange={(next) => onChange(next)}
      min={0}
      max={100}
      step={0.1}
    >
      <NumberInputGroup>
        <NumberInputControl aria-label={label} className={controlClass} />
      </NumberInputGroup>
    </NumberInput>
  )
}

function YearInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
}) {
  return (
    <NumberInput
      value={value}
      onValueChange={(next) => onChange(next)}
      step={1}
      format={yearFormat}
    >
      <NumberInputGroup>
        <NumberInputControl aria-label={label} className={controlClass} />
      </NumberInputGroup>
    </NumberInput>
  )
}

export function ContentEditor({
  content,
  industries,
}: {
  content: ResourceContent
  industries: IndustryOption[]
}) {
  const [state, action, pending] = useActionState<SaveContentState, FormData>(
    saveContent,
    { status: "idle" }
  )
  const nextKey = useRef(0)
  const newKey = (prefix: string) => `${prefix}-new-${nextKey.current++}`

  const [productions, setProductions] = useState<ProductionRow[]>(() =>
    content.productions.map((p) => ({
      key: `p-${p.year}-${p.countryCode}`,
      ...p,
    }))
  )
  const [usages, setUsages] = useState<UsageRow[]>(() =>
    content.usages.map((u) => ({
      key: `u-${u.year}-${u.industryId}`,
      industry: String(u.industryId),
      newNameKo: "",
      newSlug: "",
      share: u.share,
      year: u.year,
    }))
  )

  const industryItems = [
    ...industries.map((i) => ({ value: String(i.id), label: i.nameKo })),
    { value: NEW_INDUSTRY, label: "새 산업…" },
  ]

  const updateProduction = (key: string, patch: Partial<ProductionRow>) =>
    setProductions((rows) =>
      rows.map((r) => (r.key === key ? { ...r, ...patch } : r))
    )
  const updateUsage = (key: string, patch: Partial<UsageRow>) =>
    setUsages((rows) =>
      rows.map((r) => (r.key === key ? { ...r, ...patch } : r))
    )

  const productionsJson = JSON.stringify(
    productions.map(({ countryCode, share, year }) => ({
      countryCode,
      share,
      year,
    }))
  )
  const usagesJson = JSON.stringify(
    usages.map(({ industry, newNameKo, newSlug, share, year }) => ({
      industry:
        industry === NEW_INDUSTRY
          ? { nameKo: newNameKo, slug: newSlug }
          : industry === null
            ? null
            : { id: Number(industry) },
      share,
      year,
    }))
  )

  return (
    <form
      // action 대신 onSubmit: React의 action은 끝나면 폼을 초기화해, 검증에 실패했을 때 고친 글이 사라진다.
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => action(formData))
      }}
      className="flex flex-col gap-8"
    >
      <input type="hidden" name="slug" value={content.slug} />
      <input type="hidden" name="productions" value={productionsJson} />
      <input type="hidden" name="usages" value={usagesJson} />

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg font-semibold">공부</h2>
        <Field name="summary" className={fieldClass}>
          <FieldLabel className="font-medium">요약</FieldLabel>
          <Textarea
            defaultValue={content.summary ?? ""}
            autoResize
            className={textareaClass}
          />
        </Field>
        <Field name="priceDrivers" className={fieldClass}>
          <FieldLabel className="font-medium">가격 요인</FieldLabel>
          <Textarea
            defaultValue={content.priceDrivers ?? ""}
            autoResize
            className={textareaClass}
          />
        </Field>
        <Field name="notInvestableReason" className={fieldClass}>
          <FieldLabel className="font-medium">투자 대상이 아닌 이유</FieldLabel>
          <Textarea
            defaultValue={content.notInvestableReason ?? ""}
            autoResize
            className={textareaClass}
          />
          <FieldDescription className="text-muted-foreground">
            투자할 만한 자원이면 비워 둡니다.
          </FieldDescription>
        </Field>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold">주요 생산국</h2>
          <p className="text-sm text-muted-foreground">
            비중(%)은 0 초과 100 이하, 같은 기준 연도의 합은 100 이하
          </p>
        </div>
        {productions.length === 0 ? (
          <p className="text-sm text-muted-foreground">생산국이 없습니다.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {productions.map((row, index) => {
              const n = index + 1
              return (
                <li
                  key={row.key}
                  className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"
                >
                  <Input
                    aria-label={`생산국 ${n} 나라 코드`}
                    placeholder="CL"
                    maxLength={2}
                    value={row.countryCode}
                    onValueChange={(countryCode) =>
                      updateProduction(row.key, {
                        countryCode: countryCode.toUpperCase(),
                      })
                    }
                    className={controlClass}
                  />
                  <ShareInput
                    label={`생산국 ${n} 비중(%)`}
                    value={row.share}
                    onChange={(share) => updateProduction(row.key, { share })}
                  />
                  <YearInput
                    label={`생산국 ${n} 기준 연도`}
                    value={row.year}
                    onChange={(year) => updateProduction(row.key, { year })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`생산국 ${n} 삭제`}
                    onClick={() =>
                      setProductions((rows) =>
                        rows.filter((r) => r.key !== row.key)
                      )
                    }
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() =>
            setProductions((rows) => [
              ...rows,
              {
                key: newKey("p"),
                countryCode: "",
                share: null,
                year: defaultYear(rows),
              },
            ])
          }
        >
          <PlusIcon aria-hidden="true" />
          생산국 추가
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold">용도 비중</h2>
          <p className="text-sm text-muted-foreground">
            목록에 없는 산업은 &lsquo;새 산업&rsquo;으로 만듭니다
          </p>
        </div>
        {usages.length === 0 ? (
          <p className="text-sm text-muted-foreground">용도가 없습니다.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {usages.map((row, index) => {
              const n = index + 1
              return (
                <li key={row.key} className="flex flex-col gap-2">
                  <div className="grid grid-cols-[2fr_1fr_1fr_auto] items-center gap-2">
                    <Select
                      items={industryItems}
                      value={row.industry}
                      onValueChange={(industry) =>
                        updateUsage(row.key, { industry })
                      }
                      placeholder="산업 선택"
                    >
                      <SelectTrigger
                        aria-label={`용도 ${n} 산업`}
                        className={`${controlClass} flex items-center justify-between gap-2 text-left data-placeholder:text-muted-foreground`}
                      >
                        <SelectValue />
                        <ChevronDownIcon
                          aria-hidden="true"
                          className="size-4 opacity-60"
                        />
                      </SelectTrigger>
                      <SelectContent className="z-50 max-h-[min(20rem,var(--available-height))] min-w-(--anchor-width) overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-md">
                        {industryItems.map((item) => (
                          <SelectItem
                            key={item.value}
                            value={item.value}
                            className="flex cursor-default items-center justify-between gap-2 rounded-lg px-2 py-1.5 outline-none data-highlighted:bg-muted"
                          >
                            {item.label}
                            <SelectItemIndicator>
                              <CheckIcon className="size-4" />
                            </SelectItemIndicator>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <ShareInput
                      label={`용도 ${n} 비중(%)`}
                      value={row.share}
                      onChange={(share) => updateUsage(row.key, { share })}
                    />
                    <YearInput
                      label={`용도 ${n} 기준 연도`}
                      value={row.year}
                      onChange={(year) => updateUsage(row.key, { year })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`용도 ${n} 삭제`}
                      onClick={() =>
                        setUsages((rows) =>
                          rows.filter((r) => r.key !== row.key)
                        )
                      }
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </div>
                  {row.industry === NEW_INDUSTRY ? (
                    <div className="grid grid-cols-2 gap-2 pr-10">
                      <Input
                        aria-label={`용도 ${n} 새 산업 이름`}
                        placeholder="산업 이름 (예: 데이터센터)"
                        value={row.newNameKo}
                        onValueChange={(newNameKo) =>
                          updateUsage(row.key, { newNameKo })
                        }
                        className={controlClass}
                      />
                      <Input
                        aria-label={`용도 ${n} 새 산업 slug`}
                        placeholder="slug (예: data-center)"
                        value={row.newSlug}
                        onValueChange={(newSlug) =>
                          updateUsage(row.key, { newSlug })
                        }
                        className={controlClass}
                      />
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() =>
            setUsages((rows) => [
              ...rows,
              {
                key: newKey("u"),
                industry: null,
                newNameKo: "",
                newSlug: "",
                share: null,
                year: defaultYear(rows),
              },
            ])
          }
        >
          <PlusIcon aria-hidden="true" />
          용도 추가
        </Button>
      </section>

      <div className="flex flex-col gap-3 border-t pt-4">
        {state.status === "error" ? (
          <ul
            role="alert"
            className="flex flex-col gap-1 text-sm text-destructive"
          >
            {state.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ) : null}
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "저장 중…" : "저장"}
          </Button>
          <p role="status" className="text-sm text-muted-foreground">
            {state.status === "saved" && !pending
              ? "저장했습니다. 상세 페이지와 홈에 반영됩니다."
              : null}
          </p>
        </div>
      </div>
    </form>
  )
}
