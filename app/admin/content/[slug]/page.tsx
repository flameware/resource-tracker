import Link from "next/link"
import { notFound } from "next/navigation"

import { ContentEditor } from "@/components/admin/content-editor"
import { Button } from "@/components/ui/button"
import { getResourceContent, listIndustries } from "@/db/queries/content"
import { requireAdmin } from "@/lib/auth/guard"

import { markDraft, markReviewed } from "../actions"

type Props = { params: Promise<{ slug: string }> }

export default async function AdminResourceContentPage({ params }: Props) {
  await requireAdmin()

  const { slug } = await params
  const [content, industries] = await Promise.all([
    getResourceContent(slug),
    listIndustries(),
  ])
  if (!content) notFound()

  const reviewed = content.reviewStatus === "reviewed"

  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <Link
        href="/admin/content"
        className="self-start text-sm text-muted-foreground hover:text-foreground"
      >
        ← 콘텐츠 목록
      </Link>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold">
            {content.symbol ? `${content.symbol} · ` : null}
            {content.nameKo}
          </h1>
          <p className="text-sm text-muted-foreground">
            등급 {content.grade} · {reviewed ? "검수 완료" : "초안"} ·{" "}
            <Link href={`/resources/${content.slug}`} className="underline">
              상세 페이지
            </Link>
          </p>
        </div>
        <form action={reviewed ? markDraft : markReviewed}>
          <input type="hidden" name="slug" value={content.slug} />
          <Button type="submit" variant={reviewed ? "outline" : "default"}>
            {reviewed ? "초안으로 되돌리기" : "검수 완료"}
          </Button>
        </form>
      </header>

      {reviewed ? (
        <p className="text-sm text-muted-foreground">
          검수 완료 후 내용을 고쳐도 상태는 검수 완료로 남습니다. 다시 확인해야
          하면 초안으로 되돌리세요.
        </p>
      ) : null}

      <ContentEditor
        key={content.slug}
        content={content}
        industries={industries}
      />
    </section>
  )
}
