import type { NoteInput } from "@/db/admin/notes"

import { text } from "./form-data"
import type { Parsed } from "./price-form"

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

// 2026-02-30처럼 달력에 없는 날은 Date가 다음 달로 넘기므로 되돌려 비교해 거른다.
function parseDay(raw: string): string | null {
  const match = DAY.exec(raw)
  if (!match) return null
  const [y, m, d] = match.slice(1).map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
    ? raw
    : null
}

// 새 메모 날짜의 기본값. 서버(UTC)가 아니라 쓰는 사람의 오늘이다.
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseNote(formData: FormData): Parsed<NoteInput> {
  const writtenOn = parseDay(text(formData, "writtenOn"))
  if (!writtenOn) return { ok: false, error: "날짜를 YYYY-MM-DD로 입력하세요." }
  const body = text(formData, "body")
  if (!body) return { ok: false, error: "메모 내용을 입력하세요." }
  return { ok: true, value: { writtenOn, body } }
}
