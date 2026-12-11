import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { ResourceContent } from "@/db/queries/content"

import { ContentEditor } from "./content-editor"

const COPPER: ResourceContent = {
  slug: "copper",
  nameKo: "구리",
  symbol: "Cu",
  grade: "A",
  reviewStatus: "draft",
  summary: "전기를 잘 통한다.",
  priceDrivers: null,
  notInvestableReason: null,
  productions: [{ countryCode: "CL", share: 23, year: 2024 }],
  usages: [
    {
      industryId: 7,
      industrySlug: "wire",
      industryNameKo: "전선",
      share: 60,
      year: 2024,
    },
  ],
}

describe("ContentEditor", () => {
  it("저장된 글과 비중을 이름 붙은 칸에 채우고, 비중 목록을 폼 값으로 싣는다", () => {
    const html = renderToStaticMarkup(
      <ContentEditor
        content={COPPER}
        industries={[{ id: 7, slug: "wire", nameKo: "전선" }]}
      />
    )

    expect(html).toContain("전기를 잘 통한다.")
    expect(html).toMatch(
      /aria-label="생산국 1 나라 코드"[^>]*value="CL"|value="CL"[^>]*aria-label="생산국 1 나라 코드"/
    )
    expect(html).toContain('aria-label="용도 1 산업"')
    expect(html).toContain("전선")
    expect(html).toContain(
      `value="${JSON.stringify([{ countryCode: "CL", share: 23, year: 2024 }]).replaceAll('"', "&quot;")}"`
    )
    expect(html).toContain(
      `value="${JSON.stringify([{ industry: { id: 7 }, share: 60, year: 2024 }]).replaceAll('"', "&quot;")}"`
    )
  })
})
