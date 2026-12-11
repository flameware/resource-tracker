import {
  AddExposureForm,
  ExposureRow,
} from "@/components/admin/exposures/exposure-editor"
import { IndustryRow } from "@/components/admin/exposures/industry-editor"
import { ResourcePicker } from "@/components/admin/exposures/resource-picker"
import {
  AddStockForm,
  StockRow,
} from "@/components/admin/exposures/stock-editor"
import { listExposureResources, listExposures } from "@/db/admin/exposures"
import { listIndustries } from "@/db/admin/industries"
import { listStocks } from "@/db/admin/stocks"
import { requireAdmin } from "@/lib/auth/guard"

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function AdminExposuresPage({ searchParams }: Props) {
  await requireAdmin()
  const { resource: param } = await searchParams
  const [resources, stocks, industries] = await Promise.all([
    listExposureResources(),
    listStocks(),
    listIndustries(),
  ])
  const resource = resources.find((r) => r.slug === param)
  const exposures = resource ? await listExposures(resource.id) : []
  const drafts = resources.reduce((sum, r) => sum + r.draftCount, 0)

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold">노출</h1>
          <p className="text-sm text-muted-foreground">
            자원과 종목을 관계 유형별로 잇습니다. 근거 메모는 반드시 적고,
            확인한 노출은 검수 완료로 바꿉니다. 검수 전 노출은 모두 {drafts}
            건입니다.
          </p>
        </div>
        <ResourcePicker resources={resources} selected={resource?.slug} />
        {resource ? (
          <>
            {exposures.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {exposures.map((e) => (
                  <ExposureRow
                    key={`${e.stockId}:${e.relation}`}
                    exposure={e}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {resource.nameKo}에 붙은 노출이 아직 없습니다.
              </p>
            )}
            <h2 className="font-heading text-base font-semibold">
              {resource.nameKo}에 노출 붙이기
            </h2>
            <AddExposureForm resourceId={resource.id} stocks={stocks} />
          </>
        ) : null}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-xl font-semibold">종목</h2>
          <p className="text-sm text-muted-foreground">
            (시장, 티커)는 하나뿐입니다. 노출이 남은 종목은 지울 수 없습니다.
          </p>
        </div>
        <AddStockForm />
        <ul className="flex flex-col gap-3">
          {stocks.map((s) => (
            <StockRow key={s.id} stock={s} />
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-xl font-semibold">산업</h2>
        {industries.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {industries.map((i) => (
              <IndustryRow key={i.id} industry={i} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">산업이 아직 없습니다.</p>
        )}
      </section>
    </div>
  )
}
