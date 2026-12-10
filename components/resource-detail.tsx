import Link from "next/link"

import type { PriceHistory } from "@/db/queries/prices"
import type { ResourceDetail } from "@/db/queries/resources"
import { withSubjectParticle } from "@/lib/korean"
import { formatMonth, priceSourceCredit } from "@/lib/prices/format"

import { PriceSection } from "./price-section"

const GRADE_NOTE = {
  A: "공개 시장 가격을 매월 자동으로 수집합니다.",
  B: "거래되지만 무료 자동 수집이 어려워 분기마다 손으로 입력합니다.",
  C: "거래 시장이 사실상 없습니다.",
} as const

export function ResourceDetailView({
  resource,
  prices,
}: {
  resource: ResourceDetail
  prices: PriceHistory | null
}) {
  const isElement = resource.kind === "element"
  const latest = resource.grade !== "C" ? prices?.summary.latest : null
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/"
          className="w-fit text-sm text-muted-foreground hover:text-foreground"
        >
          ← 주기율표
        </Link>
        <div className="flex items-end gap-4">
          {resource.symbol && (
            <span
              aria-hidden
              className="flex size-16 items-center justify-center rounded-lg border bg-card text-3xl font-semibold"
            >
              {resource.symbol}
            </span>
          )}
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-2xl font-semibold">
              {resource.nameKo}{" "}
              <span className="text-base font-normal text-muted-foreground">
                {resource.nameEn}
              </span>
            </h1>
            <p className="text-sm text-muted-foreground">
              {isElement
                ? `원소 자원 · 원자번호 ${resource.atomicNumber}`
                : "비원소 자원"}
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">데이터 등급</dt>
          <dd>
            {resource.grade}등급 · {GRADE_NOTE[resource.grade]}
          </dd>
          <dt className="text-muted-foreground">카테고리</dt>
          <dd>
            {resource.categories.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && ", "}
                {c.isPrimary ? <strong>{c.nameKo}</strong> : c.nameKo}
              </span>
            ))}
          </dd>
          {resource.benchmarkLabel && (
            <>
              <dt className="text-muted-foreground">가격 지표</dt>
              <dd>
                {resource.benchmarkLabel}
                {resource.tradeUnit && ` ($/${resource.tradeUnit})`}
              </dd>
            </>
          )}
          {resource.proxyLabel && (
            <>
              <dt className="text-muted-foreground">대리 가격</dt>
              <dd>
                순수 {withSubjectParticle(resource.nameKo)} 아니라{" "}
                {resource.proxyLabel}의 가격입니다. kg당 가격은 표시하지
                않습니다.
              </dd>
            </>
          )}
        </dl>
      </header>

      {resource.grade === "C" ? (
        <Section title="투자 대상이 아닌 이유">
          <Body text={resource.notInvestableReason} />
        </Section>
      ) : (
        <Section title="가격">
          {prices && latest ? (
            <PriceSection resource={resource} prices={prices} />
          ) : (
            <Empty>
              가격 데이터가 아직 없습니다. 월별 가격 차트와 1개월·1년·5년
              변동률이 이 자리에 들어갑니다.
            </Empty>
          )}
        </Section>
      )}

      <Section title="공부" draft={resource.reviewStatus === "draft"}>
        <Body text={resource.summary} />
        {resource.priceDrivers && (
          <p className="text-sm">{resource.priceDrivers}</p>
        )}
      </Section>

      {resource.grade !== "C" && (
        <>
          <Section title="연관 산업">
            <Empty>수요 비중 순으로 산업을 나열합니다.</Empty>
          </Section>
          <Section title="연관 종목">
            <Empty>
              시장(한국·미국·ETF/ETN)과 관계 유형(생산자·소비자·추종 상품)으로
              나눠 보여줍니다.
            </Empty>
          </Section>
        </>
      )}

      <footer className="border-t pt-4 text-xs text-muted-foreground">
        {prices && latest ? (
          <SourceNote month={latest.month} source={prices.source} />
        ) : (
          "데이터 기준일과 출처: 아직 없음"
        )}
      </footer>
    </article>
  )
}

function SourceNote({ month, source }: { month: string; source: string }) {
  const credit = priceSourceCredit(source)
  return (
    <p>
      데이터 기준일: {formatMonth(month)} · 출처:{" "}
      {credit.url ? (
        <a
          href={credit.url}
          className="underline underline-offset-2 hover:text-foreground"
        >
          {credit.name}
        </a>
      ) : (
        credit.name
      )}
      {credit.license && (
        <>
          ,{" "}
          <a
            href={credit.license.url}
            className="underline underline-offset-2 hover:text-foreground"
          >
            {credit.license.name}
          </a>
        </>
      )}
    </p>
  )
}

function Section({
  title,
  draft = false,
  children,
}: {
  title: string
  draft?: boolean
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        {title}
        {draft && (
          <span className="rounded-full border px-2 py-0.5 text-xs font-normal text-muted-foreground">
            초안
          </span>
        )}
      </h2>
      {children}
    </section>
  )
}

function Body({ text }: { text: string | null }) {
  return text ? (
    <p className="text-sm">{text}</p>
  ) : (
    <Empty>아직 작성하지 않았습니다.</Empty>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">
      {children}
    </p>
  )
}
