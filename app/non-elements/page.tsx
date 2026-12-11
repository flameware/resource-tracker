import { NonElementHeatmap } from "@/components/non-element-heatmap"
import { ResourceNav } from "@/components/resource-nav"
import { listNonElements } from "@/db/queries/non-elements"
import { listChangeSummaries } from "@/db/queries/prices"
import { withRates } from "@/lib/elements"

export default async function NonElementsPage() {
  const [resources, summaries] = await Promise.all([
    listNonElements(),
    listChangeSummaries(),
  ])
  const rates = new Map(
    [...summaries].map(([slug, summary]) => [slug, summary.rates])
  )

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3">
        <ResourceNav current="non-elements" />
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">비원소 자원</h1>
          <p className="text-sm text-muted-foreground">
            원소가 아닌 원재료를 카테고리별로 모았습니다. 자원을 눌러 자원
            카드로 들어갑니다. 색은 가격 변동률입니다.
          </p>
        </div>
      </header>

      <NonElementHeatmap resources={withRates(resources, rates)} />
    </main>
  )
}
