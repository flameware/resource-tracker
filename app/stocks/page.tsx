import type { Metadata } from "next"
import { Suspense } from "react"

import { SiteNav } from "@/components/site-nav"
import { StockBrowser, StockListView } from "@/components/stock-list"
import { listStockItems } from "@/db/queries/stocks"

export const metadata: Metadata = { title: "종목 · 자원 트래커" }

export default async function StocksPage() {
  const stocks = await listStockItems()

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
      <SiteNav />
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold">종목</h1>
        <p className="text-sm text-muted-foreground">
          자원과 연결된 종목입니다. 필터는 주소에 담기니 그대로 공유할 수
          있습니다.
        </p>
      </header>
      {/* 페이지는 정적으로 만들고, 필터는 브라우저에서 주소를 읽어 건다. */}
      <Suspense fallback={<StockListView stocks={stocks} filter={{}} />}>
        <StockBrowser stocks={stocks} />
      </Suspense>
    </main>
  )
}
