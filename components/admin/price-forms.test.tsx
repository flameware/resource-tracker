import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { HeldPriceRow } from "./held-price-row"
import { ManualPriceForm } from "./manual-price-form"

describe("ManualPriceForm", () => {
  it("자원·연월·값·출처를 이름 붙은 칸으로 보낸다", () => {
    const html = renderToStaticMarkup(
      <ManualPriceForm
        resources={[
          {
            id: 3,
            slug: "lithium",
            nameKo: "리튬",
            grade: "B",
            tradeUnit: null,
          },
        ]}
      />
    )

    for (const name of ["resourceId", "month", "value", "source"]) {
      expect(html).toContain(`name="${name}"`)
    }
    for (const label of ["자원", "연월", "값(USD)", "출처"]) {
      expect(html).toContain(`>${label}</label>`)
    }
  })
})

describe("HeldPriceRow", () => {
  it("값·전월 값·변동률과 확정 버튼을 보여 준다", () => {
    const html = renderToStaticMarkup(
      <table>
        <tbody>
          <HeldPriceRow
            held={{
              resourceId: 7,
              slug: "copper",
              nameKo: "구리",
              month: "2026-11-01",
              value: 30000,
              previousValue: 12000,
              changeRate: 1.5,
              source: "pink_sheet",
            }}
          />
        </tbody>
      </table>
    )

    expect(html).toContain("$30,000")
    expect(html).toContain("$12,000")
    expect(html).toContain("+150.0%")
    expect(html).toContain('aria-label="구리 2026년 11월 확정"')
    expect(html).toContain('name="month" value="2026-11-01"')
  })
})
