import Link from "next/link"

import { listResourcesForReview } from "@/db/queries/content"
import {
  GRADES,
  REVIEW_STATUSES,
  type Grade,
  type ReviewStatus,
} from "@/db/schema"
import { requireAdmin } from "@/lib/auth/guard"
import { cn } from "@/lib/utils"

const STATUS_LABEL: Record<ReviewStatus, string> = {
  draft: "초안",
  reviewed: "검수 완료",
}

type Props = {
  searchParams: Promise<{ grade?: string; status?: string }>
}

function oneOf<T extends string>(values: readonly T[], value?: string) {
  return values.find((v) => v === value)
}

function filterHref(grade?: Grade, status?: ReviewStatus) {
  const params = new URLSearchParams()
  if (grade) params.set("grade", grade)
  if (status) params.set("status", status)
  const query = params.toString()
  return query ? `/admin/content?${query}` : "/admin/content"
}

function FilterLinks<T extends string>({
  label,
  options,
  current,
  href,
}: {
  label: string
  options: { value: T | undefined; label: string }[]
  current: T | undefined
  href: (value: T | undefined) => string
}) {
  return (
    <nav aria-label={label} className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <ul className="flex gap-1">
        {options.map((option) => (
          <li key={option.value ?? "all"}>
            <Link
              href={href(option.value)}
              aria-current={option.value === current ? "page" : undefined}
              className={cn(
                "inline-flex h-7 items-center rounded-xl px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground",
                "aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
              )}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default async function AdminContentPage({ searchParams }: Props) {
  await requireAdmin()

  const params = await searchParams
  const grade = oneOf(GRADES, params.grade)
  const status = oneOf(REVIEW_STATUSES, params.status)
  const rows = await listResourcesForReview({ grade, reviewStatus: status })

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-xl font-semibold">콘텐츠</h1>
        <p className="text-sm text-muted-foreground">
          초안을 먼저 보여줍니다. 자원을 눌러 공부 내용과 비중을 고치고
          검수합니다.
        </p>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <FilterLinks
          label="등급"
          current={grade}
          options={[
            { value: undefined, label: "전체" },
            ...GRADES.map((g) => ({ value: g, label: g })),
          ]}
          href={(g) => filterHref(g, status)}
        />
        <FilterLinks
          label="검수"
          current={status}
          options={[
            { value: undefined, label: "전체" },
            ...REVIEW_STATUSES.map((s) => ({
              value: s,
              label: STATUS_LABEL[s],
            })),
          ]}
          href={(s) => filterHref(grade, s)}
        />
      </div>

      <p className="text-sm text-muted-foreground">{rows.length}개</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          조건에 맞는 자원이 없습니다.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              <th scope="col" className="py-2 font-medium">
                자원
              </th>
              <th scope="col" className="py-2 font-medium">
                등급
              </th>
              <th scope="col" className="py-2 font-medium">
                검수
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                마지막 수정
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="border-b last:border-0">
                <td className="py-2">
                  <Link
                    href={`/admin/content/${row.slug}`}
                    className="font-medium hover:underline"
                  >
                    {row.symbol ? (
                      <span className="mr-2 inline-block w-7 text-muted-foreground">
                        {row.symbol}
                      </span>
                    ) : null}
                    {row.nameKo}
                  </Link>
                </td>
                <td className="py-2">{row.grade}</td>
                <td
                  className={cn(
                    "py-2",
                    row.reviewStatus === "draft"
                      ? "font-medium"
                      : "text-muted-foreground"
                  )}
                >
                  {STATUS_LABEL[row.reviewStatus]}
                </td>
                <td className="py-2 text-right text-muted-foreground tabular-nums">
                  {row.updatedAt.toLocaleDateString("ko-KR", {
                    timeZone: "Asia/Seoul",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
