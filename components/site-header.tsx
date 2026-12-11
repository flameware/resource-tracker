import Link from "next/link"

import { PublicOnly } from "@/components/public-only"
import { SiteNav } from "@/components/site-nav"
import { SiteSearch } from "@/components/site-search"
import { listSearchCatalog } from "@/db/queries/search"

export async function SiteHeader() {
  const catalog = await listSearchCatalog()

  return (
    <PublicOnly>
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/" className="font-heading text-base font-semibold">
              자원 트래커
            </Link>
            <SiteNav />
          </div>
          <SiteSearch catalog={catalog} />
        </div>
      </header>
    </PublicOnly>
  )
}
