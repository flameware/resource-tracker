import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { localDay } from "@/lib/admin/note-form"

import { ResourceAdminProvider } from "./resource-admin"
import { NotesPanel, ResourceNotes } from "./resource-notes"

const text = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")

describe("ResourceNotes", () => {
  it("정적으로 만든 화면에는 아무것도 그리지 않는다", () => {
    const html = renderToStaticMarkup(
      <ResourceAdminProvider slug="copper">
        <ResourceNotes />
      </ResourceAdminProvider>
    )
    expect(html).toBe("")
  })
})

describe("NotesPanel", () => {
  it("새 메모 칸의 날짜는 오늘이고, 메모는 받은 순서대로 날짜와 함께 보인다", () => {
    const html = renderToStaticMarkup(
      <NotesPanel
        slug="copper"
        today="2026-12-11"
        notes={[
          { id: 2, writtenOn: "2026-12-01", body: "재고 감소" },
          { id: 1, writtenOn: "2026-11-02", body: "칠레 파업" },
        ]}
        onChange={() => {}}
      />
    )

    expect(html).toContain('name="writtenOn"')
    expect(html).toContain('value="2026-12-11"')
    expect(html).toContain('name="body"')
    expect(html).toContain('dateTime="2026-12-01"')
    const body = text(html)
    expect(body.indexOf("재고 감소")).toBeLessThan(body.indexOf("칠레 파업"))
    expect(html).toContain('aria-label="2026-12-01 메모 수정"')
    expect(html).toContain("삭제")
  })

  it("메모가 없으면 빈 상태를 알린다", () => {
    const html = renderToStaticMarkup(
      <NotesPanel
        slug="copper"
        today="2026-12-11"
        notes={[]}
        onChange={() => {}}
      />
    )
    expect(text(html)).toContain("아직 남긴 메모가 없습니다.")
  })
})

describe("localDay", () => {
  it("기기 시간대의 날짜를 YYYY-MM-DD로 쓴다", () => {
    expect(localDay(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05")
  })
})
