import { CategoryList, PeriodicTable } from "@/components/periodic-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { listElements } from "@/db/queries/elements"
import { groupByPrimaryCategory } from "@/lib/elements"

export default async function HomePage() {
  const elements = await listElements()
  const groups = groupByPrimaryCategory(elements)

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold">자원 트래커</h1>
        <p className="text-sm text-muted-foreground">
          원소를 눌러 자원 카드로 들어갑니다. 흐린 칸은 거래 시장이 사실상 없는
          원소입니다.
        </p>
      </header>

      <Tabs defaultValue="table">
        <TabsList aria-label="보기 방식">
          <TabsTrigger value="table">주기율표</TabsTrigger>
          <TabsTrigger value="categories">카테고리별</TabsTrigger>
        </TabsList>
        <TabsContent value="table" className="pt-2">
          <PeriodicTable elements={elements} />
        </TabsContent>
        <TabsContent value="categories" className="pt-2">
          <CategoryList groups={groups} />
        </TabsContent>
      </Tabs>
    </main>
  )
}
