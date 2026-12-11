import { WatchlistTable } from "@/components/admin/watchlist-table"
import { listWatchlist } from "@/db/admin/watchlist"
import { requireAdmin } from "@/lib/auth/guard"

export default async function AdminWatchlistPage() {
  await requireAdmin()
  const resources = await listWatchlist()

  return (
    <section className="flex flex-col gap-3">
      <h1 className="font-heading text-xl font-semibold">관심 자원</h1>
      <WatchlistTable resources={resources} />
    </section>
  )
}
