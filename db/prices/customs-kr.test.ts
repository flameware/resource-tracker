import { asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import { nitemtradeXml, type ImportRow } from "@/lib/prices/customs-kr.fixture"

import * as schema from "../schema"
import { seedElements } from "../seed/seed-elements"
import { createTestDb, type TestDb } from "../test-db"
import { CustomsKrKeyMissingError, importCustomsKr } from "./customs-kr"

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
})

/** 요청의 국가에 맞는 행만 돌려준다(기간은 무시). 부른 주소를 남긴다. */
function fakeApi(rows: readonly ImportRow[]) {
  const requests: string[] = []
  const fetch = async (input: string | URL | Request) => {
    requests.push(String(input))
    const country = new URL(String(input)).searchParams.get("cntyCd")
    return new Response(nitemtradeXml(rows.filter((r) => r[1] === country)))
  }
  return { fetch: fetch as typeof globalThis.fetch, requests }
}

async function galliumPrices() {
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
    .where(eq(schema.resources.symbol, "Ga"))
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
        holdLargeMoves: false,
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
    expect(api.requests.every((url) => url.includes("hsSgn=8112923000"))).toBe(
      true
    )
  })

  it("다시 받은 최근 달 값이 정정됐으면 자동 값을 덮어쓴다", async () => {
    const months = { from: "2024-01", to: "2024-12" }
    await importCustomsKr(
      {
        apiKey: "key",
        months,
        holdLargeMoves: false,
        fetch: fakeApi([["2024.10", "CN", 785_380, 2000]]).fetch,
      },
      db
    )

    const run = await importCustomsKr(
      {
        apiKey: "key",
        months,
        holdLargeMoves: true,
        fetch: fakeApi([["2024.10", "CN", 800_000, 2000]]).fetch,
      },
      db
    )

    expect(run.result).toMatchObject({ inserted: 0, revised: 1 })
    expect((await galliumPrices()).map((p) => p.value)).toEqual([400])
  })

  it("키가 없으면 API를 부르지 않고 키 없음 에러를 던진다", async () => {
    const api = fakeApi([])

    await expect(
      importCustomsKr(
        {
          apiKey: undefined,
          months: { from: "2024-01", to: "2024-12" },
          holdLargeMoves: false,
          fetch: api.fetch,
        },
        db
      )
    ).rejects.toThrow(CustomsKrKeyMissingError)
    expect(api.requests).toEqual([])
  })
})
