export function SectionPlaceholder({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-1">
      <h1 className="font-heading text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">아직 준비 중입니다.</p>
    </section>
  )
}
