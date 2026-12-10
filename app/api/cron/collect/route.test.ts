import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { CollectOptions, CollectReport } from "@/db/prices/collect"

const { collectPrices, revalidatePath } = vi.hoisted(() => ({
  collectPrices: vi.fn<(options: CollectOptions) => Promise<CollectReport>>(),
  revalidatePath: vi.fn(),
}))
vi.mock("@/db/prices/collect", () => ({ collectPrices }))
vi.mock("next/cache", () => ({ revalidatePath }))

const { GET } = await import("./route")

const SECRET = "test-cron-secret"

function request(authorization?: string) {
  return new Request("http://localhost/api/cron/collect", {
    headers: authorization ? { authorization } : {},
  })
}

const REPORT: CollectReport = {
  sources: [
    {
      source: "pink_sheet",
      outcome: "updated",
      sourceUpdatedOn: "2026-12-02",
      inserted: 12,
      revised: 0,
      held: 0,
    },
    {
      source: "fred",
      outcome: "unchanged",
      sourceUpdatedOn: "2026-12-01",
      inserted: 0,
      revised: 0,
      held: 0,
    },
  ],
  revalidated: ["/", "/resources/copper"],
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", SECRET)
  vi.stubEnv("FRED_API_KEY", "fred-key")
  collectPrices.mockReset()
  revalidatePath.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("GET /api/cron/collect", () => {
  it.each([
    ["비밀값이 없으면", undefined],
    ["비밀값이 틀리면", "Bearer wrong"],
    ["Bearer 형식이 아니면", SECRET],
  ])("%s 401이고 수집하지 않는다", async (_, authorization) => {
    const response = await GET(request(authorization))

    expect(response.status).toBe(401)
    expect(collectPrices).not.toHaveBeenCalled()
  })

  it("서버에 CRON_SECRET이 없으면 어떤 요청도 401이다", async () => {
    vi.stubEnv("CRON_SECRET", "")

    const response = await GET(request("Bearer "))

    expect(response.status).toBe(401)
    expect(collectPrices).not.toHaveBeenCalled()
  })

  it("비밀값이 맞으면 수집하고, 수집기가 고른 경로를 revalidatePath로 다시 생성한다", async () => {
    collectPrices.mockImplementation(async (options) => {
      options.revalidate(REPORT.revalidated)
      return REPORT
    })

    const response = await GET(request(`Bearer ${SECRET}`))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(REPORT)
    expect(collectPrices.mock.calls[0]![0].fredApiKey).toBe("fred-key")
    expect(revalidatePath.mock.calls).toEqual([["/"], ["/resources/copper"]])
  })
})
