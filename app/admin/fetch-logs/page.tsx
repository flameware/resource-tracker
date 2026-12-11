import { lastSuccessBySource, listFetchLogs } from "@/db/admin/fetch-logs"
import type { FetchOutcome, PriceSource } from "@/db/schema"
import { formatKst } from "@/lib/admin/format"
import { requireAdmin } from "@/lib/auth/guard"

const SOURCE_LABELS: Record<PriceSource, string> = {
  pink_sheet: "Pink Sheet",
  fred: "FRED",
  imf: "IMF",
  customs_kr: "관세청",
}

const OUTCOME_LABELS: Record<FetchOutcome, string> = {
  updated: "반영",
  unchanged: "변동 없음",
  failed: "실패",
}

const RECENT_RUNS = 60

export default async function AdminFetchLogsPage() {
  await requireAdmin()
  const [successes, logs] = await Promise.all([
    lastSuccessBySource(),
    listFetchLogs({ limit: RECENT_RUNS }),
  ])

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="font-heading text-xl font-semibold">수집 로그</h1>
        <dl className="grid gap-2 sm:grid-cols-2">
          {successes.map(({ source, ranAt }) => (
            <div key={source} className="rounded-2xl border px-4 py-3">
              <dt className="text-sm text-muted-foreground">
                {SOURCE_LABELS[source]} 마지막 성공
              </dt>
              <dd className="font-medium tabular-nums">
                {ranAt ? formatKst(ranAt) : "없음"}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">
          최근 실행 {RECENT_RUNS}건
        </h2>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            아직 수집 기록이 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-medium">시각</th>
                  <th className="py-2 pr-4 font-medium">출처</th>
                  <th className="py-2 pr-4 font-medium">결과</th>
                  <th className="py-2 pr-4 font-medium">출처 갱신일</th>
                  <th className="py-2 pr-4 text-right font-medium">추가</th>
                  <th className="py-2 pr-4 text-right font-medium">수정</th>
                  <th className="py-2 pr-4 text-right font-medium">보류</th>
                  <th className="py-2 font-medium">메시지</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b align-top last:border-0">
                    <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                      {formatKst(log.ranAt)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {SOURCE_LABELS[log.source]}
                    </td>
                    <td
                      className={
                        log.outcome === "failed"
                          ? "py-2 pr-4 whitespace-nowrap text-destructive"
                          : "py-2 pr-4 whitespace-nowrap"
                      }
                    >
                      {OUTCOME_LABELS[log.outcome]}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                      {log.sourceUpdatedOn ?? "—"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {log.inserted}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {log.revised}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {log.held}
                    </td>
                    <td className="py-2 break-all text-muted-foreground">
                      {log.message ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
