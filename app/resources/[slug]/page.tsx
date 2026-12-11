import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"

import { ResourceAdminProvider } from "@/components/resource-admin"
import { ResourceDetailView } from "@/components/resource-detail"
import { getPriceHistory } from "@/db/queries/prices"
import { getResource, listResourceSlugs } from "@/db/queries/resources"

// generateMetadata와 페이지가 같은 렌더에서 한 번만 읽게 한다.
const loadResource = cache((slug: string) => getResource(slug))

// 빌드 때 만든 자원만 연다. 새 자원은 다음 배포에서 생긴다.
export const dynamicParams = false

export async function generateStaticParams() {
  const slugs = await listResourceSlugs()
  return slugs.map((slug) => ({ slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const resource = await loadResource(slug)
  return {
    title: resource ? `${resource.nameKo} · 자원 트래커` : "자원 트래커",
  }
}

export default async function ResourcePage({ params }: Props) {
  const { slug } = await params
  const [resource, prices] = await Promise.all([
    loadResource(slug),
    getPriceHistory(slug),
  ])
  if (!resource) notFound()

  return (
    <main className="mx-auto flex max-w-3xl flex-col px-4 py-6 sm:px-6">
      <ResourceAdminProvider slug={slug}>
        <ResourceDetailView resource={resource} prices={prices} />
      </ResourceAdminProvider>
    </main>
  )
}
