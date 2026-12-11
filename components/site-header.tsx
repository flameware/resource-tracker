import Link from "next/link"

import { PublicOnly } from "@/components/public-only"
import { SiteSearch } from "@/components/site-search"
import { listSearchCatalog } from "@/db/queries/search"

export async function SiteHeader() {
  const catalog = await listSearchCatalog()

  return (
    <PublicOnly>
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="font-heading text-base font-semibold">
            자원 트래커
          </Link>
          <SiteSearch catalog={catalog} />
        </div>
      </header>
    </PublicOnly>
  )
}
