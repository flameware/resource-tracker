import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { nitemtradeXml, type ImportRow } from "@/lib/prices/customs-kr.fixture"

import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { importCustomsKr } from "./customs-kr"
import { SourceKeyMissingError } from "./fetch-log"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

/**
 * HS 코드별 수입 행을 갖고 요청의 HS 코드 행을 모두 돌려준다(기간은 무시). 행 배열만 주면 갈륨 행이다.
 * 부른 주소를 남긴다.
 */
function fakeApi(
  rows: readonly ImportRow[] | Record<string, readonly ImportRow[]>
) {
  const byCode: Record<string, readonly ImportRow[]> = Array.isArray(rows)
    ? { "8112923000": rows as readonly ImportRow[] }
    : (rows as Record<string, readonly ImportRow[]>)
  const requests: string[] = []
  const fetch = async (input: string | URL | Request) => {
    requests.push(String(input))
    const hsCode = new URL(String(input)).searchParams.get("hsSgn")!
    return new Response(nitemtradeXml(byCode[hsCode] ?? []))
  }
  return { fetch: fetch as typeof globalThis.fetch, requests }
}

async function galliumPrices() {
  return pricesOf("Ga")
}

async function pricesOf(symbol: string) {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
      source: schema.prices.source,
      inputMethod: schema.prices.inputMethod,
      status: schema.prices.status,
    })
    .from(schema.prices)
    .innerJoin(
      schema.resources,
      eq(schema.resources.id, schema.prices.resourceId)
    )
    .where(eq(schema.resources.symbol, symbol))
    .orderBy(asc(schema.prices.month))
}

const auto = { source: "customs_kr", inputMethod: "auto", status: "confirmed" }

describe("importCustomsKr", () => {
  it("갈륨의 월 수입 단가를 출처 customs_kr의 자동 확정 값으로 넣는다", async () => {
    const api = fakeApi([
      ["2024.09", "CN", 380_140, 1000],
      ["2024.10", "CN", 785_380, 2000],
      ["2024.11", "CN", 129_070, 300],
      ["2024.11", "US", 661, 1],
    ])

    const run = await importCustomsKr(
      {
        apiKey: "key",
        months: { from: "2024-01", to: "2024-12" },
        fetch: api.fetch,
      },
      db
    )

    expect(run.result).toMatchObject({ inserted: 3, revised: 0, held: 0 })
    expect(await galliumPrices()).toEqual([
      { month: "2024-09-01", value: 380.14, ...auto },
      { month: "2024-10-01", value: 392.69, ...auto },
      // (129,070 + 661) ÷ 301
      { month: "2024-11-01", value: 431, ...auto },
    ])
    expect(api.requests.some((url) => url.includes("hsSgn=8112923000"))).toBe(
      true
    )
  })

  it("로듐은 kg당 단가를 troy oz 단가로 바꿔 넣고, 같은 자석 단가는 한 번만 받아 네오디뮴·프라세오디뮴에 함께 넣는다", async () => {
    const api = fakeApi({
      "7110310000": [["2026.11", "ZA", 11_600_000, 40]],
      "8505119000": [
        ["2026.11", "CN", 50_000_000, 800_000],
        ["2026.11", "JP", 12_750_000, 200_000],
      ],
    })

    await importCustomsKr(
      {
        apiKey: "key",
        months: { from: "2026-01", to: "2026-11" },
        fetch: api.fetch,
      },
      db
    )

    // 290,000 USD/kg × 0.0311034768 kg/troy oz
    expect(await pricesOf("Rh")).toEqual([
      { month: "2026-11-01", value: expect.closeTo(9020.008, 3), ...auto },
    ])
    // 62,750,000 ÷ 1,000,000
    const magnet = [{ month: "2026-11-01", value: 62.75, ...auto }]
    expect(await pricesOf("Nd")).toEqual(magnet)
    expect(await pricesOf("Pr")).toEqual(magnet)
    const magnetRequests = api.requests.filter((url) =>
      url.includes("hsSgn=8505119000")
    )
    expect(magnetRequests).toHaveLength(1)
  })

  it("다시 받은 최근 달 값이 정정됐으면 자동 값을 덮어쓴다", async () => {
    const months = { from: "2024-01", to: "2024-12" }
    await importCustomsKr(
      {
        apiKey: "key",
        months,
        fetch: fakeApi([["2024.10", "CN", 785_380, 2000]]).fetch,
      },
      db
    )

    const run = await importCustomsKr(
      {
        apiKey: "key",
        months,
        fetch: fakeApi([["2024.10", "CN", 800_000, 2000]]).fetch,
      },
      db
    )

    expect(run.result).toMatchObject({ inserted: 0, revised: 1 })
    expect((await galliumPrices()).map((p) => p.value)).toEqual([400])
  })

  it("다시 받은 달의 수입량이 정정돼 기준선 미만이 되면 그 달의 자동 값을 지우고 수동 값은 둔다", async () => {
    const months = { from: "2024-01", to: "2024-12" }
    await importCustomsKr(
      {
        apiKey: "key",
        months,
        fetch: fakeApi([
          ["2024.09", "CN", 380_140, 1000],
          ["2024.10", "CN", 785_380, 2000],
        ]).fetch,
      },
      db
    )
    const [gallium] = await db
      .select({ id: schema.resources.id })
      .from(schema.resources)
      .where(eq(schema.resources.symbol, "Ga"))
    await db.insert(schema.prices).values({
      resourceId: gallium!.id,
      month: "2024-11-01",
      value: 500,
      source: "관리자 입력",
      inputMethod: "manual",
      status: "confirmed",
    })

    const run = await importCustomsKr(
      {
        apiKey: "key",
        months,
        fetch: fakeApi([
          ["2024.09", "CN", 380_140, 1000],
          // 10월은 2t이 아니라 20kg이었다. 11월도 기준선 미만이지만 수동 값이다.
          ["2024.10", "CN", 7_800, 20],
          ["2024.11", "CN", 4_000, 10],
        ]).fetch,
      },
      db
    )

    expect(run.result).toMatchObject({ inserted: 0, revised: 1 })
    expect(run.result.changedResourceIds).toEqual([gallium!.id])
    expect(await galliumPrices()).toEqual([
      { month: "2024-09-01", value: 380.14, ...auto },
      {
        month: "2024-11-01",
        value: 500,
        source: "관리자 입력",
        inputMethod: "manual",
        status: "confirmed",
      },
    ])
  })

  it("키가 없으면 API를 부르지 않고 키 없음 에러를 던진다", async () => {
    const api = fakeApi([])

    await expect(
      importCustomsKr(
        {
          apiKey: undefined,
          months: { from: "2024-01", to: "2024-12" },
          fetch: api.fetch,
        },
        db
      )
    ).rejects.toThrow(SourceKeyMissingError)
    expect(api.requests).toEqual([])
  })
})
