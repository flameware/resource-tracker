const KST = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

/** `2026-12-09 06:00 KST` */
export function formatKst(date: Date): string {
  const part = Object.fromEntries(
    KST.formatToParts(date).map((p) => [p.type, p.value])
  )
  return `${part.year}-${part.month}-${part.day} ${part.hour}:${part.minute} KST`
}
