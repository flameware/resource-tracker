import { describe, expect, it } from "vitest"

import {
  CustomsKrError,
  fetchImportUnitValues,
  lastPublishedMonth,
} from "./customs-kr"
import {
  nitemtradeErrorXml,
  nitemtradeXml,
  UNREGISTERED_KEY_XML,
  type ImportRow,
} from "./customs-kr.fixture"

const KEY = "abc%2Bdef%3D%3D"

/** 국가별 수입 행을 갖고, 요청 기간에 드는 모든 나라의 행을 돌려준다. 부른 주소를 남긴다. */
function fakeApi(rows: readonly ImportRow[]) {
  const requests: string[] = []
  const fetch = async (input: string | URL | Request) => {
    requests.push(String(input))
    const url = new URL(String(input))
    const q = url.searchParams
    const yymm = (year: string) => year.replace(".", "")
    const served = rows.filter(
      ([year]) =>
        yymm(year) >= q.get("strtYymm")! && yymm(year) <= q.get("endYymm")!
    )
    return new Response(nitemtradeXml(served), {
      headers: { "content-type": "application/xml;charset=UTF-8" },
    })
  }
  return { fetch: fetch as typeof globalThis.fetch, requests }
}

describe("lastPublishedMonth", () => {
  it.each([
    // 2026-12-15 23:59 KST: 11월은 아직 정정 전이라 10월까지다.
    ["2026-12-15T14:59:59Z", "2026-10"],
    // 2026-12-16 00:00 KST부터 11월을 낸다.
    ["2026-12-15T15:00:00Z", "2026-11"],
    // 2027-01-01 08:00 KST
    ["2026-12-31T23:00:00Z", "2026-11"],
    ["2027-01-15T12:00:00Z", "2026-11"],
    ["2027-01-16T00:00:00Z", "2026-12"],
  ])("%s 기준으로 공개된 마지막 달은 %s다", (now, month) => {
    expect(lastPublishedMonth(new Date(now))).toBe(month)
  })
})

describe("fetchImportUnitValues", () => {
  it("M월 값은 M-2~M월 수입금액 합 ÷ 수입량 합(USD/kg)이고, 계산에 필요한 앞선 2개월도 받는다", async () => {
    const api = fakeApi([
      ["2024.07", "CN", 100_000, 1000],
      ["2024.08", "CN", 300_000, 1000],
      ["2024.09", "CN", 380_140, 1000],
      ["2024.10", "CN", 785_380, 2000],
      ["2024.10", "JP", 1_686_274, 3000],
      ["2024.10", "US", 121, 1],
    ])

    const { values } = await fetchImportUnitValues(
      "8112923000",
      { from: "2024-09", to: "2024-10" },
      KEY,
      api.fetch
    )

    expect(values).toEqual([
      // (100,000 + 300,000 + 380,140) ÷ 3,000
      { month: "2024-09-01", value: 260.046_666_666_666_7 },
      // (300,000 + 380,140 + 785,380 + 1,686,274 + 121) ÷ (1,000 + 1,000 + 5,001)
      { month: "2024-10-01", value: expect.closeTo(450.21, 2) },
    ])
    const [first] = api.requests.map((url) => new URL(url).searchParams)
    expect(first!.get("strtYymm")).toBe("202407")
  })
  it("그 달 수입이 없어도 앞선 두 달 수입이 있으면 값을 낸다", async () => {
    const api = fakeApi([["2026.01", "CN", 65_000, 50]])

    const { values } = await fetchImportUnitValues(
      "8112923000",
      { from: "2026-01", to: "2026-04" },
      KEY,
      api.fetch
    )

    expect(values).toEqual([
      { month: "2026-01-01", value: 1300 },
      { month: "2026-02-01", value: 1300 },
      { month: "2026-03-01", value: 1300 },
    ])
  })
  it("수입량 기준선은 3개월 합계 수입량에 적용한다", async () => {
    const api = fakeApi([
      // 3개월 합이 50kg이면 남는다.
      ["2026.01", "CN", 45_000, 30],
      ["2026.03", "JP", 20_000, 20],
      // 9~11월 합이 49kg
      ["2026.10", "CN", 18_000, 5],
      ["2026.11", "DE", 158_400, 44],
      // 수입량이 0kg으로 반올림된 소액 건
      ["2026.12", "US", 258, 0],
    ])

    const { values } = await fetchImportUnitValues(
      "8112923000",
      { from: "2026-03", to: "2026-12" },
      KEY,
      api.fetch
    )

    expect(values).toEqual([{ month: "2026-03-01", value: 1300 }])
  })
  it("수입량 기준선은 시리즈마다 다르다: 로듐은 3개월 40kg도 값을 낸다", async () => {
    const api = fakeApi([["2026.11", "ZA", 11_600_000, 40]])

    const { values } = await fetchImportUnitValues(
      "7110310000",
      { from: "2026-11", to: "2026-11" },
      KEY,
      api.fetch
    )

    expect(values).toEqual([{ month: "2026-11-01", value: 290_000 }])
  })
  it("기준선이 정해지지 않은 HS 코드는 부르지 않고 에러를 던진다", async () => {
    const api = fakeApi([])

    await expect(
      fetchImportUnitValues(
        "9999999999",
        { from: "2026-01", to: "2026-11" },
        KEY,
        api.fetch
      )
    ).rejects.toThrow(/9999999999/)
    expect(api.requests).toEqual([])
  })
  it("앞선 2개월을 더한 기간이 1년을 넘으면 12개월씩 나눠 국가 코드 없이 한 번씩 받고, Encoding 키를 다시 인코딩하지 않는다", async () => {
    const api = fakeApi([
      ["2024.03", "CN", 22_000, 100],
      ["2025.02", "CN", 23_000, 100],
      ["2025.03", "CN", 24_000, 100],
      ["2026.02", "JP", 25_000, 100],
    ])

    const { values } = await fetchImportUnitValues(
      "8112923000",
      { from: "2024-03", to: "2026-02" },
      KEY,
      api.fetch
    )

    expect(values.map((v) => [v.month, v.value])).toEqual([
      ["2024-03-01", 220],
      ["2024-04-01", 220],
      ["2024-05-01", 220],
      ["2025-02-01", 230],
      ["2025-03-01", 235],
      ["2025-04-01", 235],
      ["2025-05-01", 240],
      ["2026-02-01", 250],
    ])
    const windows = api.requests
      .map((url) => new URL(url).searchParams)
      .map((q) => [q.get("strtYymm"), q.get("endYymm")])
    expect(windows).toEqual([
      ["202401", "202412"],
      ["202501", "202512"],
      ["202601", "202602"],
    ])
    for (const url of api.requests) {
      expect(url).toContain(`serviceKey=${KEY}&`)
      expect(url).toContain("hsSgn=8112923000")
      expect(url).not.toContain("cntyCd")
    }
  })
  it.each([
    [
      "조회 기간 오류",
      new Response(
        nitemtradeErrorXml(
          "99",
          "시작과 종료의 조회기간은 1년이내 기간만 가능합니다."
        )
      ),
      /99.*1년이내/,
    ],
    [
      "등록되지 않은 키",
      new Response(UNREGISTERED_KEY_XML),
      /SERVICE_KEY_IS_NOT_REGISTERED_ERROR/,
    ],
    ["HTTP 오류", new Response("unavailable", { status: 503 }), /503/],
  ])("%s면 키를 드러내지 않는 에러를 던진다", async (_, response, message) => {
    const fetch = (async () => response.clone()) as typeof globalThis.fetch

    const run = fetchImportUnitValues(
      "8112923000",
      { from: "2026-01", to: "2026-11" },
      KEY,
      fetch
    )

    await expect(run).rejects.toThrow(CustomsKrError)
    await expect(run).rejects.toThrow(message)
    await expect(run).rejects.not.toThrow(KEY)
  })
  it("동시에 여러 요청을 보내면 429로 막히므로 한 번에 하나씩 부른다", async () => {
    const api = fakeApi([["2026.01", "CN", 65_000, 50]])
    let inFlight = 0
    const oneAtATime = (async (input: string | URL | Request) => {
      if (inFlight > 0)
        return new Response("Too Many Requests", { status: 429 })
      inFlight++
      try {
        await new Promise((resolve) => setTimeout(resolve, 1))
        return await api.fetch(input)
      } finally {
        inFlight--
      }
    }) as typeof globalThis.fetch

    const { values } = await fetchImportUnitValues(
      "8112923000",
      { from: "2026-01", to: "2026-11" },
      KEY,
      oneAtATime
    )

    expect(values.map((v) => v.month)).toEqual([
      "2026-01-01",
      "2026-02-01",
      "2026-03-01",
    ])
  })
})
