export function Section({
  title,
  draft = false,
  children,
}: {
  title: string
  draft?: boolean
  children: React.ReactNode
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        {title}
        {draft && <DraftBadge />}
      </h2>
      {children}
    </section>
  )
}

export function DraftBadge() {
  return (
    <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs font-normal text-muted-foreground">
      초안
    </span>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">
      {children}
    </p>
  )
}
