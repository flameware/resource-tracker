import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { SiteNav } from "@/components/site-nav"
import { StockDetailView } from "@/components/stock-detail"
import { getStock, listStockParams } from "@/db/queries/stocks"
import { parseMarketSegment } from "@/lib/stocks"

// generateMetadata와 페이지가 같은 렌더에서 한 번만 읽게 한다.
const loadStock = cache(async (segment: string, ticker: string) => {
  const market = parseMarketSegment(segment)
  return market ? getStock(market, decodeURIComponent(ticker)) : null
})

// 빌드 때 만든 종목만 연다. 새 종목은 다음 배포에서 생긴다.
export const dynamicParams = false

export async function generateStaticParams() {
  return listStockParams()
}

type Props = { params: Promise<{ market: string; ticker: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { market, ticker } = await params
  const stock = await loadStock(market, ticker)
  return { title: stock ? `${stock.name} · 자원 트래커` : "자원 트래커" }
}

export default async function StockPage({ params }: Props) {
  const { market, ticker } = await params
  const stock = await loadStock(market, ticker)
  if (!stock) notFound()

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
      <SiteNav />
      <StockDetailView stock={stock} />
    </main>
  )
}
