import { cn } from "cn"
import Link from "next/link"

import type { WatchedResource } from "@/db/admin/watchlist"
import { TONE_TEXT } from "@/components/price-section"
import { resourceHref } from "@/lib/elements"
import { CHANGE_PERIODS } from "@/lib/prices/change-rate"
import { formatChange, formatMonth } from "@/lib/prices/format"
import { changeTone } from "@/lib/prices/heatmap"

export function WatchlistTable({
  resources,
}: {
  resources: WatchedResource[]
}) {
  if (resources.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        관심 자원이 없습니다. 자원 상세에서 ‘관심 자원’ 버튼을 누르면 여기에
        모입니다.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b text-left text-muted-foreground">
          <tr>
            <th className="py-2 pr-4 font-medium">자원</th>
            <th className="py-2 pr-4 font-medium">기준 월</th>
            {CHANGE_PERIODS.map(({ key, label }) => (
              <th key={key} className="py-2 pr-4 text-right font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {resources.map(({ slug, nameKo, symbol, change }) => (
            <tr key={slug} className="border-b last:border-0">
              <td className="py-2 pr-4">
                <Link
                  href={resourceHref(slug)}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {nameKo}
                </Link>
                {symbol && (
                  <span className="ml-1.5 text-muted-foreground">{symbol}</span>
                )}
              </td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                {change?.latest ? (
                  formatMonth(change.latest.month)
                ) : (
                  <span className="text-muted-foreground">가격 없음</span>
                )}
              </td>
              {CHANGE_PERIODS.map(({ key }) => {
                const rate = change?.rates[key] ?? null
                return (
                  <td
                    key={key}
                    className={cn(
                      "py-2 pr-4 text-right tabular-nums",
                      TONE_TEXT[changeTone(rate)]
                    )}
                  >
                    {rate === null ? (
                      <>
                        <span aria-hidden>—</span>
                        <span className="sr-only">비교할 가격 없음</span>
                      </>
                    ) : (
                      formatChange(rate)
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
