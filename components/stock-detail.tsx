import Link from "next/link"

import type { StockDetail, StockExposure } from "@/db/queries/stocks"
import { resourceHref } from "@/lib/elements"
import {
  INTENSITY_LABEL,
  MARKET_LABEL,
  PRODUCT_TYPE_LABEL,
  quoteUrl,
  RELATION_LABEL,
} from "@/lib/study"

import { DraftBadge, Empty, Section } from "./detail-section"

export function StockDetailView({ stock }: { stock: StockDetail }) {
  const groups = groupByResource(stock.exposures)
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/stocks"
          className="w-fit text-sm text-muted-foreground hover:text-foreground"
        >
          ← 종목 목록
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold break-words">
            {stock.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            <span className="tabular-nums">{stock.ticker}</span> ·{" "}
            {MARKET_LABEL[stock.market]} ·{" "}
            {PRODUCT_TYPE_LABEL[stock.productType]}
          </p>
        </div>
        <a
          href={quoteUrl(stock.market, stock.ticker)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit text-sm underline-offset-2 hover:underline"
        >
          {stock.market === "KR" ? "네이버증권" : "Yahoo Finance"}에서 시세 보기
          <span aria-hidden> ↗</span>
          <span className="sr-only"> (새 탭)</span>
        </a>
      </header>

      <Section title="연결된 자원">
        {groups.length === 0 ? (
          <Empty>연결된 자원이 아직 없습니다.</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {groups.map(({ resource, exposures }) => (
              <li
                key={resource.slug}
                className="flex flex-col gap-2 rounded-lg border bg-card px-3 py-2.5"
              >
                <Link
                  href={resourceHref(resource.slug)}
                  className="w-fit font-medium underline-offset-2 hover:underline"
                >
                  {resource.nameKo}
                  {resource.symbol && (
                    <span className="ms-1.5 text-sm font-normal text-muted-foreground">
                      {resource.symbol}
                    </span>
                  )}
                </Link>
                <ul className="flex flex-col divide-y">
                  {exposures.map((e) => (
                    <li
                      key={e.relation}
                      className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0"
                    >
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                        <span className="font-medium">
                          {RELATION_LABEL[e.relation]}
                        </span>
                        <span className="text-muted-foreground">
                          노출도 {INTENSITY_LABEL[e.intensity]}
                        </span>
                        {e.reviewStatus === "draft" && <DraftBadge />}
                      </p>
                      <p className="text-sm leading-relaxed">{e.rationale}</p>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </article>
  )
}

function groupByResource(items: readonly StockExposure[]) {
  const groups = new Map<
    string,
    { resource: StockExposure["resource"]; exposures: StockExposure[] }
  >()
  for (const e of items) {
    const group = groups.get(e.resource.slug)
    if (group) group.exposures.push(e)
    else groups.set(e.resource.slug, { resource: e.resource, exposures: [e] })
  }
  return [...groups.values()]
}
