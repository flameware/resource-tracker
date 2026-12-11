import { HomeHeatmap } from "@/components/home-heatmap"
import { ResourceNav } from "@/components/resource-nav"
import { listElements } from "@/db/queries/elements"
import { listChangeSummaries } from "@/db/queries/prices"
import { withRates } from "@/lib/elements"

export default async function HomePage() {
  const [elements, summaries] = await Promise.all([
    listElements(),
    listChangeSummaries(),
  ])
  const rates = new Map(
    [...summaries].map(([slug, summary]) => [slug, summary.rates])
  )

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3">
        <ResourceNav current="elements" />
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">자원 트래커</h1>
          <p className="text-sm text-muted-foreground">
            원소를 눌러 자원 카드로 들어갑니다. 칸 색은 가격 변동률이고, 흐린
            칸은 거래 시장이 사실상 없는 원소입니다.
          </p>
        </div>
      </header>

      <HomeHeatmap elements={withRates(elements, rates)} />
    </main>
  )
}
