import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import type { AdminExposure } from "@/db/admin/exposures"

import { ExposureRow } from "./exposure-editor"

const EXPOSURE: AdminExposure = {
  resourceId: 1,
  stockId: 2,
  relation: "producer",
  intensity: "high",
  rationale: "세계 최대 리튬 생산자",
  reviewStatus: "draft",
  market: "US",
  ticker: "ALB",
  stockName: "Albemarle",
  productType: "stock",
}

describe("ExposureRow", () => {
  it("초안이면 검수 완료 버튼을, 검수 완료면 되돌리기 버튼을 보인다", () => {
    const draft = renderToStaticMarkup(<ExposureRow exposure={EXPOSURE} />)
    expect(draft).toContain("초안")
    expect(draft).toContain('name="reviewStatus" value="reviewed"')

    const reviewed = renderToStaticMarkup(
      <ExposureRow exposure={{ ...EXPOSURE, reviewStatus: "reviewed" }} />
    )
    expect(reviewed).toContain("초안으로 되돌리기")
    expect(reviewed).toContain('name="reviewStatus" value="draft"')
  })

  it("근거 메모를 필수 입력으로 채워 둔다", () => {
    const html = renderToStaticMarkup(<ExposureRow exposure={EXPOSURE} />)
    expect(html).toMatch(/<textarea[^>]*name="rationale"[^>]*required/)
    expect(html).toContain("세계 최대 리튬 생산자</textarea>")
  })

  it("삭제 버튼은 폼을 제출하지 않는다", () => {
    const html = renderToStaticMarkup(<ExposureRow exposure={EXPOSURE} />)
    expect(html).toMatch(
      /<button[^>]*type="button"[^>]*data-slot="alert-dialog-trigger"|<button[^>]*data-slot="alert-dialog-trigger"[^>]*type="button"/
    )
  })
})
