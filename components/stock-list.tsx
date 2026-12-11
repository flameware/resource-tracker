"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Select } from "@ui-sdk/react/select"
import { cn } from "cn"

import {
  ChoiceContent,
  ChoiceTrigger,
} from "@/components/admin/exposures/controls"
import { MARKETS, RELATIONS } from "@/db/schema"
import {
  filterStocks,
  parseStockFilter,
  stockDetailHref,
  stocksHref,
  STOCK_TYPE_FILTERS,
  type StockFilter,
  type StockListItem,
  type StockTypeFilter,
} from "@/lib/stocks"
import { MARKET_LABEL, PRODUCT_TYPE_LABEL, RELATION_LABEL } from "@/lib/study"

import { Empty } from "./detail-section"

const TYPE_LABEL: Record<StockTypeFilter, string> = {
  stock: "주식",
  etp: "ETF/ETN",
}

const ALL_RESOURCES = "all"

export function StockBrowser({ stocks }: { stocks: StockListItem[] }) {
  const params = useSearchParams()
  return <StockListView stocks={stocks} filter={parseStockFilter(params)} />
}

export function StockListView({
  stocks,
  filter,
}: {
  stocks: StockListItem[]
  filter: StockFilter
}) {
  const shown = filterStocks(stocks, filter)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <FilterGroup
          label="시장"
          filter={filter}
          field="market"
          options={MARKETS.map((m) => ({ value: m, label: MARKET_LABEL[m] }))}
        />
        <FilterGroup
          label="상품 유형"
          filter={filter}
          field="type"
          options={STOCK_TYPE_FILTERS.map((t) => ({
            value: t,
            label: TYPE_LABEL[t],
          }))}
        />
        <FilterGroup
          label="관계 유형"
          filter={filter}
          field="relation"
          options={RELATIONS.map((r) => ({
            value: r,
            label: RELATION_LABEL[r],
          }))}
        />
        <ResourceFilter stocks={stocks} filter={filter} />
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        종목 {shown.length}개
      </p>

      {shown.length === 0 ? (
        <Empty>
          조건에 맞는 종목이 없습니다.{" "}
          <Link href="/stocks" className="underline underline-offset-2">
            필터 모두 풀기
          </Link>
        </Empty>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {shown.map((s) => (
            <StockRow key={`${s.market}:${s.ticker}`} stock={s} />
          ))}
        </ul>
      )}
    </div>
  )
}

function StockRow({ stock: s }: { stock: StockListItem }) {
  return (
    <li className="flex flex-col gap-1.5 px-3 py-2.5">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <Link
          href={stockDetailHref(s.market, s.ticker)}
          className="font-medium break-words underline-offset-2 hover:underline"
        >
          {s.name}
        </Link>
        <span className="text-xs text-muted-foreground">
          <span className="tabular-nums">{s.ticker}</span> ·{" "}
          {MARKET_LABEL[s.market]} · {PRODUCT_TYPE_LABEL[s.productType]}
        </span>
      </div>
      {s.exposures.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 text-xs">
          {s.exposures.map((e) => (
            <li
              key={`${e.resource.slug}:${e.relation}`}
              className="rounded-full border px-2 py-0.5"
            >
              {e.resource.nameKo}{" "}
              <span className="text-muted-foreground">
                {RELATION_LABEL[e.relation]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function FilterGroup<K extends "market" | "type" | "relation">({
  label,
  filter,
  field,
  options,
}: {
  label: string
  filter: StockFilter
  field: K
  options: { value: NonNullable<StockFilter[K]>; label: string }[]
}) {
  const choices = [{ value: undefined, label: "전체" }, ...options]
  return (
    <div
      role="group"
      aria-label={`${label} 필터`}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="w-16 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <ul className="flex flex-wrap gap-1">
        {choices.map((choice) => {
          const current = filter[field] === choice.value
          return (
            <li key={choice.value ?? "all"}>
              <Link
                href={stocksHref({ ...filter, [field]: choice.value })}
                aria-current={current ? "true" : undefined}
                scroll={false}
                className={cn(
                  "inline-flex h-8 items-center rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  "aria-[current=true]:bg-muted aria-[current=true]:font-medium aria-[current=true]:text-foreground"
                )}
              >
                {choice.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ResourceFilter({
  stocks,
  filter,
}: {
  stocks: StockListItem[]
  filter: StockFilter
}) {
  const router = useRouter()
  const resources = new Map<string, string>()
  for (const s of stocks)
    for (const e of s.exposures)
      resources.set(e.resource.slug, e.resource.nameKo)
  const choices = [
    { value: ALL_RESOURCES, label: "전체" },
    ...[...resources]
      .sort(([, a], [, b]) => a.localeCompare(b, "ko"))
      .map(([value, label]) => ({ value, label })),
  ]

  return (
    <Field className="flex flex-wrap items-center gap-2 text-sm">
      <FieldLabel className="w-16 shrink-0 text-muted-foreground">
        자원
      </FieldLabel>
      <Select
        items={choices}
        value={filter.resource ?? ALL_RESOURCES}
        onValueChange={(value) => {
          if (typeof value !== "string") return
          const resource = value === ALL_RESOURCES ? undefined : value
          router.push(stocksHref({ ...filter, resource }), { scroll: false })
        }}
      >
        <ChoiceTrigger className="w-56" />
        <ChoiceContent choices={choices} />
      </Select>
    </Field>
  )
}
