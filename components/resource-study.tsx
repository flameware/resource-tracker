import Link from "next/link"
import { cn } from "cn"

import type { ResourceDetail } from "@/db/queries/resources"
import {
  countryName,
  formatShare,
  groupExposures,
  INTENSITY_LABEL,
  PRODUCT_TYPE_LABEL,
  quoteUrl,
  sharesWithRest,
  type ExposureItem,
  type ShareRow,
} from "@/lib/study"
import { stockDetailHref } from "@/lib/stocks"

import { DraftBadge, Section } from "./detail-section"

export function hasStudy(resource: ResourceDetail): boolean {
  return Boolean(
    resource.summary ||
    resource.priceDrivers ||
    resource.productions ||
    resource.usages
  )
}

export function StudySection({ resource }: { resource: ResourceDetail }) {
  if (!hasStudy(resource)) return null
  const { summary, priceDrivers, productions, usages } = resource
  return (
    <Section title="공부" draft={resource.reviewStatus === "draft"}>
      {summary && <p className="text-sm leading-relaxed">{summary}</p>}
      {priceDrivers && (
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-medium">가격을 움직이는 요인</h3>
          <ul className="list-disc space-y-1 ps-5 text-sm leading-relaxed">
            {priceDrivers
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => (
                <li key={line}>{line}</li>
              ))}
          </ul>
        </div>
      )}
      {productions && (
        <ShareList
          title="주요 생산국"
          year={productions.year}
          rows={productions.rows.map((r) => ({
            label: countryName(r.countryCode),
            share: r.share,
          }))}
        />
      )}
      {usages && (
        <ShareList
          title="주요 용도"
          year={usages.year}
          rows={usages.rows.map((r) => ({ label: r.nameKo, share: r.share }))}
        />
      )}
    </Section>
  )
}

function ShareList({
  title,
  year,
  rows,
}: {
  title: string
  year: number
  rows: ShareRow[]
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">
        {title}{" "}
        <span className="font-normal text-muted-foreground">
          ({year}년 기준)
        </span>
      </h3>
      <ul className="flex flex-col gap-2">
        {sharesWithRest(rows).map((row) => (
          <li key={row.label} className="flex flex-col gap-1 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn(row.rest && "text-muted-foreground")}>
                {row.label}
              </span>
              <span className="tabular-nums">{formatShare(row.share)}</span>
            </div>
            <div aria-hidden className="h-1.5 rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full",
                  row.rest ? "bg-muted-foreground/40" : "bg-chart-3"
                )}
                style={{ width: `${Math.min(row.share, 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function IndustrySection({ resource }: { resource: ResourceDetail }) {
  if (!resource.usages) return null
  const rows = [...resource.usages.rows].sort((a, b) => b.share - a.share)
  return (
    <Section title="연관 산업">
      <ol className="flex flex-col divide-y rounded-lg border">
        {rows.map((row) => (
          <li key={row.slug} className="flex flex-col gap-0.5 px-3 py-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{row.nameKo}</span>
              <span className="text-muted-foreground tabular-nums">
                {formatShare(row.share)}
              </span>
            </div>
            {row.description && (
              <p className="text-sm text-muted-foreground">{row.description}</p>
            )}
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function StockSection({ resource }: { resource: ResourceDetail }) {
  const groups = groupExposures(resource.exposures)
  if (groups.length === 0) return null
  return (
    <Section title="연관 종목">
      <div className="flex flex-col gap-5">
        {groups.map((group) => (
          <div key={group.market} className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">{group.label}</h3>
            {group.relations.map((r) => (
              <div key={r.relation} className="flex flex-col gap-2">
                <h4 className="text-xs font-medium text-muted-foreground">
                  {r.label}
                </h4>
                <ul className="flex flex-col gap-2">
                  {r.exposures.map((e) => (
                    <ExposureCard key={e.ticker} exposure={e} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Section>
  )
}

function ExposureCard({ exposure: e }: { exposure: ExposureItem }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-lg border bg-card px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link
          href={stockDetailHref(e.market, e.ticker)}
          className="font-medium break-words underline-offset-2 hover:underline"
        >
          {e.name}
        </Link>
        {e.reviewStatus === "draft" && <DraftBadge />}
        <a
          href={quoteUrl(e.market, e.ticker)}
          target="_blank"
          rel="noopener noreferrer"
          className="ms-auto text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          시세
          <span aria-hidden> ↗</span>
          <span className="sr-only"> (새 탭에서 {e.name} 시세 보기)</span>
        </a>
      </div>
      <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{e.ticker}</span>
        <span aria-hidden>·</span>
        <span>{PRODUCT_TYPE_LABEL[e.productType]}</span>
        <span aria-hidden>·</span>
        <span>노출도 {INTENSITY_LABEL[e.intensity]}</span>
      </p>
      <p className="text-sm leading-relaxed">{e.rationale}</p>
    </li>
  )
}
