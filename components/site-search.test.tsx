// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import type { SearchCatalog } from "@/lib/search"

import { SiteSearch } from "./site-search"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))

const CATALOG: SearchCatalog = {
  resources: [
    { slug: "copper", nameKo: "구리", nameEn: "Copper", symbol: "Cu" },
    { slug: "curium", nameKo: "퀴륨", nameEn: "Curium", symbol: "Cm" },
  ],
  stocks: [
    {
      market: "US",
      ticker: "CPER",
      name: "United States Copper Index Fund",
      productType: "etf",
    },
    { market: "KR", ticker: "010130", name: "고려아연", productType: "stock" },
  ],
}

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {}
  HTMLElement.prototype.hidePopover = function () {}
  Element.prototype.getAnimations = () => []
  Element.prototype.scrollIntoView = function () {}
  Element.prototype.checkVisibility = () => true
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
  document.elementsFromPoint = () => []
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover] { display: block !important }",
    })
  )
})

const loadCatalog = vi.fn(async () => CATALOG)

beforeEach(() => {
  push.mockClear()
  loadCatalog.mockClear()
  loadCatalog.mockImplementation(async () => CATALOG)
})
afterEach(cleanup)

async function openWithShortcut() {
  const user = userEvent.setup()
  render(<SiteSearch loadCatalog={loadCatalog} />)
  await user.keyboard("{Control>}k{/Control}")
  const dialog = await screen.findByRole("dialog", { name: "검색" })
  const input = within(dialog).getByRole("combobox", { name: "자원·종목 검색" })
  return { user, dialog, input }
}

const highlighted = (dialog: HTMLElement) =>
  dialog.querySelector('[data-slot="command-item"][data-highlighted]')

describe("SiteSearch", () => {
  it("머리글 버튼을 누르면 검색창이 열리고 입력칸에 초점이 간다", async () => {
    const user = userEvent.setup()
    render(<SiteSearch loadCatalog={loadCatalog} />)
    await user.click(screen.getByRole("button", { name: /검색/ }))
    const dialog = await screen.findByRole("dialog", { name: "검색" })
    expect(document.activeElement).toBe(within(dialog).getByRole("combobox"))
  })

  it("Ctrl+K로 열고, 결과를 자원과 종목으로 나눠 보인다", async () => {
    const { user, dialog, input } = await openWithShortcut()
    expect(document.activeElement).toBe(input)
    await user.keyboard("copper")

    const resources = within(dialog).getByRole("group", { name: "자원" })
    const stocks = within(dialog).getByRole("group", { name: "종목" })
    expect(within(resources).getAllByRole("option")).toHaveLength(1)
    expect(within(resources).getByRole("option").textContent).toContain("구리")
    expect(within(stocks).getAllByRole("option")).toHaveLength(1)
    expect(within(stocks).getByRole("option").textContent).toContain("CPER")
  })

  it("화살표로 결과 사이를 옮기고 Enter로 상세에 간다", async () => {
    const { user, dialog } = await openWithShortcut()
    await user.keyboard("copper")
    expect(highlighted(dialog)?.textContent).toContain("구리")

    await user.keyboard("{ArrowDown}")
    expect(highlighted(dialog)?.textContent).toContain("CPER")

    await user.keyboard("{Enter}")
    expect(push).toHaveBeenCalledWith("/stocks/us/CPER")
    expect(screen.queryByRole("dialog", { name: "검색" })).toBeNull()
  })

  it("원소 기호로 찾아 Enter로 자원 상세에 간다", async () => {
    const { user } = await openWithShortcut()
    await user.keyboard("Cu{Enter}")
    expect(push).toHaveBeenCalledWith("/resources/copper")
  })

  it("맞는 것이 없으면 그렇다고 알린다", async () => {
    const { user, dialog } = await openWithShortcut()
    await user.keyboard("zzz")
    expect(within(dialog).queryAllByRole("option")).toHaveLength(0)
    expect(dialog.textContent).toContain("찾는 자원이나 종목이 없습니다")
  })

  it("Escape를 두 번 누르면 닫히고 초점이 머리글 버튼으로 돌아간다", async () => {
    const { user } = await openWithShortcut()
    await user.keyboard("구리")
    await user.keyboard("{Escape}{Escape}")
    expect(screen.queryByRole("dialog", { name: "검색" })).toBeNull()
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /검색/ })
    )
  })

  it("검색 목록은 처음 열 때 한 번만 불러온다", async () => {
    const user = userEvent.setup()
    render(<SiteSearch loadCatalog={loadCatalog} />)
    expect(loadCatalog).not.toHaveBeenCalled()

    await user.keyboard("{Control>}k{/Control}")
    await user.keyboard("구리")
    const dialog = await screen.findByRole("dialog", { name: "검색" })
    expect(await within(dialog).findByRole("option")).toBeTruthy()
    await user.keyboard("{Escape}{Escape}")
    await user.keyboard("{Control>}k{/Control}")

    expect(loadCatalog).toHaveBeenCalledTimes(1)
  })

  it("불러오지 못하면 알리고, 다시 열 때 다시 불러온다", async () => {
    loadCatalog.mockRejectedValueOnce(new Error("offline"))
    const user = userEvent.setup()
    render(<SiteSearch loadCatalog={loadCatalog} />)

    await user.keyboard("{Control>}k{/Control}")
    const dialog = await screen.findByRole("dialog", { name: "검색" })
    expect(
      await within(dialog).findByText("검색 목록을 불러오지 못했습니다.")
    ).toBeTruthy()
    await user.keyboard("{Escape}")
    await user.keyboard("{Control>}k{/Control}")
    await user.keyboard("구리")

    expect(loadCatalog).toHaveBeenCalledTimes(2)
    expect(
      await within(
        await screen.findByRole("dialog", { name: "검색" })
      ).findByRole("option")
    ).toBeTruthy()
  })
})
