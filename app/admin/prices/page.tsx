import { HeldPriceRow } from "@/components/admin/held-price-row"
import { ManualPriceForm } from "@/components/admin/manual-price-form"
import { listHeldPrices, listManualPriceResources } from "@/db/admin/prices"
import { requireAdmin } from "@/lib/auth/guard"

export default async function AdminPricesPage() {
  await requireAdmin()
  const [resources, held] = await Promise.all([
    listManualPriceResources(),
    listHeldPrices(),
  ])

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold">
            B등급 가격 입력
          </h1>
          <p className="text-sm text-muted-foreground">
            손으로 넣은 달은 수집기가 다시 건드리지 않습니다. 자동 값을 덮어쓰면
            그 달도 수동 값이 됩니다.
          </p>
        </div>
        <ManualPriceForm resources={resources} />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold">
            보류 가격{" "}
            <span className="text-muted-foreground">{held.length}</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            전월 대비 50% 넘게 움직였거나 비어 있는 값입니다. 확정하기 전에는
            화면에 쓰지 않습니다. 값을 고쳐 확정하면 그 달은 수동 값이 됩니다.
          </p>
        </div>
        {held.length === 0 ? (
          <p className="text-sm text-muted-foreground">보류 가격이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-medium">자원</th>
                  <th className="py-2 pr-4 font-medium">연월</th>
                  <th className="py-2 pr-4 text-right font-medium">값</th>
                  <th className="py-2 pr-4 text-right font-medium">전월 값</th>
                  <th className="py-2 pr-4 text-right font-medium">변동률</th>
                  <th className="py-2 font-medium">확정</th>
                </tr>
              </thead>
              <tbody>
                {held.map((row) => (
                  <HeldPriceRow
                    key={`${row.resourceId}-${row.month}`}
                    held={row}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
