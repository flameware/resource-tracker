import { and, asc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"

import {
  API_KEY,
  observationsResponse,
  seriesResponse,
  URANIUM_OBSERVATIONS,
} from "@/lib/prices/fred.fixture"
import { CUSTOMS_KR_API } from "@/lib/prices/customs-kr"
import { nitemtradeXml, type ImportRow } from "@/lib/prices/customs-kr.fixture"
import { IMF_FILE_URL } from "@/lib/prices/imf"
import {
  externalSheet,
  IMF_COLUMNS,
  imfWorkbook,
} from "@/lib/prices/imf.fixture"
import { PINK_SHEET_PAGE_URL } from "@/lib/prices/pink-sheet"
import {
  monthlyPrices,
  pinkSheetWorkbook,
} from "@/lib/prices/pink-sheet.fixture"

import * as schema from "../schema"
import { ELEMENT_PRICING } from "../seed/catalog"
import { NON_ELEMENTS } from "../seed/non-elements"
import { seedElements } from "../seed/seed-elements"
import { seedNonElements } from "../seed/seed-non-elements"
import { createTestDb, type TestDb } from "../test-db"
import { collectPrices } from "./collect"

const MONTHLY_URL =
  "https://thedocs.worldbank.org/en/doc/abc-0050012026/related/CMO-Historical-Data-Monthly.xlsx"
const FRED_API = "https://api.stlouisfed.org/fred/"

const SERIES = Object.values(ELEMENT_PRICING)
  .filter((p) => p.priceSource === "pink_sheet")
  .map((p) => p.priceSeries!)

/** 모든 Pink Sheet 열에 같은 값을 넣되, 구리 열만 `copper`로 바꿀 수 있다. */
function sheet(
  updated: string,
  rows: { month: string; base: number; copper?: number }[]
) {
  return pinkSheetWorkbook(
    monthlyPrices({
      updated: `Updated on ${updated}`,
      headers: SERIES,
      rows: rows.map(({ month, base, copper }) => [
        month,
        ...SERIES.map((name) =>
          name === "Copper" && copper !== undefined ? copper : base
        ),
      ]),
    })
  )
}

type SourceFile = { file: Buffer; lastModified: string }

type Source = {
  pinkSheet?: SourceFile | "down"
  fred?: { lastUpdated: string; observations: typeof URANIUM_OBSERVATIONS }
  imf?: SourceFile
  customsKr?: ImportRow[]
}

// 조건부 GET(If-Modified-Since)을 흉내 낸다.
function serveFile(source: SourceFile, init?: RequestInit): Response {
  const since = new Headers(init?.headers).get("if-modified-since")
  if (since && new Date(since) >= new Date(source.lastModified)) {
    return new Response(null, { status: 304 })
  }
  return new Response(new Uint8Array(source.file), {
    headers: { "last-modified": source.lastModified },
  })
}

/** IMF의 코발트·팔라듐·몰리브덴 열과 값이 비어 있는 리튬·망간·규소 열. 몰리브덴은 톤당 값이다. */
function imfFile(rows: [month: string, co: number, pd: number, mo: number][]) {
  const { cobalt, palladium, molybdenum, lithium, manganese, silicon } =
    IMF_COLUMNS
  return imfWorkbook(
    externalSheet(
      [cobalt, palladium, molybdenum, lithium, manganese, silicon],
      rows.map((row) => [...row, null, null, null])
    )
  )
}

/** Pink Sheet 페이지·파일, FRED API, IMF 파일, 관세청 API를 흉내 낸다. 없는 출처는 503이다. 부른 주소를 남긴다. */
function fakeSources(source: Source) {
  const calls: string[] = []
  // 관세청 요청의 쿼리(기간·HS 코드). 키는 남기지 않는다.
  const customsQueries: URLSearchParams[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push(url.split("?")[0]!)
    const { pinkSheet, fred, imf, customsKr } = source
    if (url === PINK_SHEET_PAGE_URL) {
      if (pinkSheet === "down" || !pinkSheet) {
        return new Response("unavailable", { status: 503 })
      }
      return new Response(`<a href="${MONTHLY_URL}">Monthly prices</a>`)
    }
    if (url === MONTHLY_URL && pinkSheet && pinkSheet !== "down") {
      return serveFile(pinkSheet, init)
    }
    if (url === IMF_FILE_URL) {
      return imf
        ? serveFile(imf, init)
        : new Response("unavailable", { status: 503 })
    }
    if (url.startsWith(CUSTOMS_KR_API)) {
      if (!customsKr) return new Response("unavailable", { status: 503 })
      const query = new URL(url).searchParams
      query.delete("serviceKey")
      customsQueries.push(query)
      const yymm = (year: string) => year.replace(".", "")
      const served = customsKr.filter(
        ([year]) =>
          yymm(year) >= query.get("strtYymm")! &&
          yymm(year) <= query.get("endYymm")!
      )
      return new Response(
        nitemtradeXml(query.get("hsSgn") === "8112923000" ? served : [])
      )
    }
    if (url.startsWith(FRED_API) && fred) {
      const path = new URL(url).pathname.replace(/^\/fred\//, "")
      const body =
        path === "series"
          ? seriesResponse(fred.lastUpdated)
          : observationsResponse(fred.observations)
      return Response.json(body)
    }
    throw new Error(`unexpected ${url}`)
  }
  return { fetch: fetch as typeof globalThis.fetch, calls, customsQueries }
}

let db: TestDb
let revalidated: string[][]

beforeEach(async () => {
  db = await createTestDb()
  await seedElements(db)
  revalidated = []
})

function collect(
  source: Source,
  {
    apiKey = API_KEY as string | null,
    customsKrKey = "customs-key" as string | null,
    now = new Date("2026-12-11T00:00:00Z"),
  } = {}
) {
  const fake = fakeSources(source)
  const run = collectPrices(
    {
      fredApiKey: apiKey ?? undefined,
      customsKrApiKey: customsKrKey ?? undefined,
      now,
      fetch: fake.fetch,
      revalidate: (paths) => revalidated.push(paths),
    },
    db
  )
  return { run, calls: fake.calls, customsQueries: fake.customsQueries }
}

async function logs() {
  return db
    .select({
      source: schema.fetchLogs.source,
      outcome: schema.fetchLogs.outcome,
      sourceUpdatedOn: schema.fetchLogs.sourceUpdatedOn,
      inserted: schema.fetchLogs.inserted,
      held: schema.fetchLogs.held,
      message: schema.fetchLogs.message,
    })
    .from(schema.fetchLogs)
    .orderBy(asc(schema.fetchLogs.id))
}

async function resourceIdOf(symbol: string) {
  const [row] = await db
    .select({ id: schema.resources.id })
    .from(schema.resources)
    .where(eq(schema.resources.symbol, symbol))
  return row!.id
}

async function pricesOf(symbol: string) {
  return db
    .select({
      month: schema.prices.month,
      value: schema.prices.value,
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

const DECEMBER = {
  lastModified: "Wed, 02 Dec 2026 20:08:47 GMT",
  rows: [
    { month: "2026M10", base: 100 },
    { month: "2026M11", base: 101 },
  ],
}
const FRED_DECEMBER = {
  lastUpdated: "2026-12-01 10:58:36-06",
  observations: URANIUM_OBSERVATIONS,
}

describe("collectPrices", () => {
  it("갱신된 출처를 반영하고 홈과 값이 바뀐 자원 상세만 다시 생성한다", async () => {
    // 우라늄은 이미 같은 값이 다 들어 있다 — FRED는 갱신일만 새롭다.
    await collect({ fred: FRED_DECEMBER }).run
    revalidated = []
    const file = await sheet("December 02, 2026", DECEMBER.rows)

    const { run } = collect({
      pinkSheet: { file, lastModified: DECEMBER.lastModified },
      fred: { ...FRED_DECEMBER, lastUpdated: "2026-12-08 09:00:00-06" },
    })
    const report = await run

    expect(report.sources).toMatchObject([
      { source: "pink_sheet", outcome: "updated", inserted: 24 },
      { source: "fred", outcome: "unchanged", sourceUpdatedOn: "2026-12-08" },
      { source: "imf", outcome: "failed" },
      { source: "customs_kr", outcome: "failed" },
    ])
    expect(revalidated).toHaveLength(1)
    expect(revalidated[0]!.sort()).toEqual(
      [
        "/",
        ...[
          "aluminium",
          "iron",
          "copper",
          "lead",
          "tin",
          "nickel",
          "zinc",
          "gold",
          "platinum",
          "silver",
          "potassium",
          "phosphorus",
        ].map((slug) => `/resources/${slug}`),
      ].sort()
    )
  })

  it("일일 수집은 새 달이 전월 대비 50% 넘게 움직이면 보류한다", async () => {
    await collect({
      pinkSheet: {
        file: await sheet("December 02, 2026", DECEMBER.rows),
        lastModified: DECEMBER.lastModified,
      },
    }).run

    const { run } = collect({
      pinkSheet: {
        file: await sheet("January 05, 2027", [
          ...DECEMBER.rows,
          { month: "2026M12", base: 102, copper: 300 },
        ]),
        lastModified: "Tue, 05 Jan 2027 20:00:00 GMT",
      },
    })
    await run

    expect((await pricesOf("Cu")).at(-1)).toEqual({
      month: "2026-12-01",
      value: 300,
      status: "held",
    })
    expect((await logs()).at(-4)).toMatchObject({
      source: "pink_sheet",
      outcome: "updated",
      sourceUpdatedOn: "2027-01-05",
      inserted: 12,
      held: 1,
    })
    // 보류된 값은 화면에 보이지 않으므로 구리 상세는 다시 생성하지 않는다.
    expect(revalidated.at(-1)).not.toContain("/resources/copper")
  })

  it("파일이 마지막 반영 뒤로 바뀌지 않았으면(304) 적용하지 않고 unchanged로 남긴다", async () => {
    const pinkSheet = {
      file: await sheet("December 02, 2026", DECEMBER.rows),
      lastModified: DECEMBER.lastModified,
    }
    await collect({ pinkSheet, fred: FRED_DECEMBER }).run
    revalidated = []

    const { run, calls } = collect({ pinkSheet, fred: FRED_DECEMBER })
    const report = await run

    expect(report.sources).toMatchObject([
      { source: "pink_sheet", outcome: "unchanged" },
      { source: "fred", outcome: "unchanged" },
      { source: "imf", outcome: "failed" },
      { source: "customs_kr", outcome: "failed" },
    ])
    expect((await logs()).slice(-4, -2)).toMatchObject([
      {
        source: "pink_sheet",
        outcome: "unchanged",
        sourceUpdatedOn: "2026-12-02",
        inserted: 0,
      },
      { source: "fred", outcome: "unchanged", sourceUpdatedOn: "2026-12-01" },
    ])
    expect(calls).not.toContain(`${FRED_API}series/observations`)
    expect(revalidated).toEqual([])
  })

  it("파일을 받았어도 시트 갱신일이 마지막 반영과 같으면 적용하지 않는다", async () => {
    await collect({
      pinkSheet: {
        file: await sheet("December 02, 2026", DECEMBER.rows),
        lastModified: DECEMBER.lastModified,
      },
    }).run

    // 같은 판을 늦게 다시 올렸다 — Last-Modified만 새롭다.
    const { run } = collect({
      pinkSheet: {
        file: await sheet("December 02, 2026", [
          { month: "2026M10", base: 100 },
          { month: "2026M11", base: 101, copper: 150 },
        ]),
        lastModified: "Fri, 04 Dec 2026 01:00:00 GMT",
      },
    })
    const report = await run

    expect(report.sources[0]).toMatchObject({ outcome: "unchanged" })
    expect((await pricesOf("Cu")).at(-1)?.value).toBe(101)
  })

  it("한 출처가 실패해도 다른 출처는 반영하고 실패 이유를 남긴다", async () => {
    const { run, calls } = collect({ pinkSheet: "down", fred: FRED_DECEMBER })
    const report = await run

    expect(report.sources).toMatchObject([
      { source: "pink_sheet", outcome: "failed" },
      { source: "fred", outcome: "updated", inserted: 6 },
      { source: "imf", outcome: "failed" },
      { source: "customs_kr", outcome: "failed" },
    ])
    expect(await logs()).toMatchObject([
      {
        source: "pink_sheet",
        outcome: "failed",
        message: expect.stringContaining("503"),
      },
      { source: "fred", outcome: "updated" },
      {
        source: "imf",
        outcome: "failed",
        message: expect.stringContaining("503"),
      },
      {
        source: "customs_kr",
        outcome: "failed",
        message: expect.stringContaining("503"),
      },
    ])
    expect(revalidated).toEqual([["/", "/resources/uranium"]])
    expect(calls.filter((url) => url === `${FRED_API}series`)).toHaveLength(1)
  })

  it("FRED 키가 없으면 FRED만 건너뛰고 이유를 남긴다", async () => {
    const { run, calls } = collect(
      {
        pinkSheet: {
          file: await sheet("December 02, 2026", DECEMBER.rows),
          lastModified: DECEMBER.lastModified,
        },
      },
      { apiKey: null }
    )
    const report = await run

    expect(report.sources).toMatchObject([
      { source: "pink_sheet", outcome: "updated" },
      {
        source: "fred",
        outcome: "failed",
        message: "FRED_API_KEY is not set; FRED skipped",
      },
      { source: "imf", outcome: "failed" },
      { source: "customs_kr", outcome: "failed" },
    ])
    expect(calls.some((url) => url.startsWith(FRED_API))).toBe(false)
  })

  it("관리자가 수동으로 넣은 달은 다음 수집이 다른 값을 가져와도 그대로 둔다", async () => {
    await collect({
      pinkSheet: {
        file: await sheet("December 02, 2026", DECEMBER.rows),
        lastModified: DECEMBER.lastModified,
      },
    }).run
    const [copper] = await db
      .select({ id: schema.resources.id })
      .from(schema.resources)
      .where(eq(schema.resources.symbol, "Cu"))
    // 수동 입력은 B등급만 받으므로, 보류 가격을 고쳐 확정한 것과 같은 상태를 직접 만든다.
    await db
      .update(schema.prices)
      .set({ value: 120, inputMethod: "manual", status: "confirmed" })
      .where(
        and(
          eq(schema.prices.resourceId, copper!.id),
          eq(schema.prices.month, "2026-11-01")
        )
      )
    revalidated = []

    await collect({
      pinkSheet: {
        file: await sheet("January 05, 2027", [
          { month: "2026M10", base: 100 },
          { month: "2026M11", base: 101, copper: 105 },
        ]),
        lastModified: "Tue, 05 Jan 2027 20:00:00 GMT",
      },
    }).run

    expect(await pricesOf("Cu")).toEqual([
      { month: "2026-10-01", value: 100, status: "confirmed" },
      { month: "2026-11-01", value: 120, status: "confirmed" },
    ])
    expect(revalidated.flat()).not.toContain("/resources/copper")
  })

  it("비원소 자원도 같은 Pink Sheet에서 수집하고 그 상세 페이지와 비원소 탭을 다시 생성한다", async () => {
    await seedNonElements(db)
    const headers = [...SERIES, ...NON_ELEMENTS.map((r) => r.priceSeries)]
    const file = await pinkSheetWorkbook(
      monthlyPrices({
        headers,
        rows: [
          ["2026M10", ...headers.map((h) => (h === "Maize" ? 205.5 : 100))],
          ["2026M11", ...headers.map((h) => (h === "Maize" ? 211.8 : 100))],
        ],
      })
    )

    const report = await collect({
      pinkSheet: { file, lastModified: DECEMBER.lastModified },
    }).run

    expect(report.sources[0]).toMatchObject({
      source: "pink_sheet",
      outcome: "updated",
      inserted: (12 + 15) * 2,
    })
    const [corn] = await db
      .select({ id: schema.resources.id })
      .from(schema.resources)
      .where(eq(schema.resources.slug, "corn"))
    expect(
      await db
        .select({ month: schema.prices.month, value: schema.prices.value })
        .from(schema.prices)
        .where(eq(schema.prices.resourceId, corn!.id))
        .orderBy(asc(schema.prices.month))
    ).toEqual([
      { month: "2026-10-01", value: 205.5 },
      { month: "2026-11-01", value: 211.8 },
    ])
    expect(revalidated.flat()).toEqual(
      expect.arrayContaining([
        "/non-elements",
        ...NON_ELEMENTS.map((r) => `/resources/${r.slug}`),
      ])
    )
  })
  it("IMF 시리즈를 수집하고, 파일이 그대로면 두 번째 수집은 내려받지 않고 결과가 같다", async () => {
    const imf = {
      file: await imfFile([
        ["2026M7", 55_000, 1_300, 70_000],
        ["2026M8", 55_853.75, 1_348.25, 71_466.5],
      ]),
      lastModified: "Fri, 02 Oct 2026 12:36:47 GMT",
    }

    const first = await collect({ imf }).run
    const stored = await Promise.all(["Co", "Pd", "Mo"].map(pricesOf))
    revalidated = []
    const second = await collect({ imf }).run

    expect(first.sources.find((s) => s.source === "imf")).toMatchObject({
      outcome: "updated",
      sourceUpdatedOn: "2026-10-02",
      inserted: 6,
    })
    expect(stored[2]).toEqual([
      { month: "2026-07-01", value: 70, status: "confirmed" },
      { month: "2026-08-01", value: 71.4665, status: "confirmed" },
    ])
    expect(second.sources.find((s) => s.source === "imf")).toMatchObject({
      outcome: "unchanged",
      sourceUpdatedOn: "2026-10-02",
      inserted: 0,
    })
    expect(await Promise.all(["Co", "Pd", "Mo"].map(pricesOf))).toEqual(stored)
    expect(revalidated).toEqual([])
  })

  it("관세청 갈륨은 공개된 마지막 달까지 최근 12개월을 앞선 2개월과 함께 다시 받아 3개월 수입 단가로 넣고 갈륨 상세를 다시 생성한다", async () => {
    // 2026-12-11에는 11월이 아직 공개 전이라 10월까지다.
    const { run, customsQueries } = collect({
      customsKr: [
        // 2025-11 값에 드는 앞선 달
        ["2025.09", "CN", 60_000, 60],
        ["2026.01", "CN", 90_079, 71],
        ["2026.03", "CN", 17_550, 40],
        ["2026.03", "JP", 30_450, 30],
        ["2026.10", "CN", 18_000, 5],
        ["2026.11", "CN", 100_000, 100],
      ],
    })
    const report = await run

    expect(report.sources.at(-1)).toMatchObject({
      source: "customs_kr",
      outcome: "updated",
      inserted: 6,
    })
    const january = { value: expect.closeTo(1_268.718, 3), status: "confirmed" }
    const march = { value: expect.closeTo(685.714, 3), status: "confirmed" }
    expect(await pricesOf("Ga")).toEqual([
      { month: "2025-11-01", value: 1000, status: "confirmed" },
      // 90,079 ÷ 71
      { month: "2026-01-01", ...january },
      { month: "2026-02-01", ...january },
      // (90,079 + 17,550 + 30,450) ÷ 141
      {
        month: "2026-03-01",
        value: expect.closeTo(979.284, 3),
        status: "confirmed",
      },
      // (17,550 + 30,450) ÷ 70
      { month: "2026-04-01", ...march },
      { month: "2026-05-01", ...march },
      // 8~10월은 5kg뿐이라 기준선 미만이다.
    ])
    const windows = customsQueries.map(
      (q) => `${q.get("strtYymm")}-${q.get("endYymm")}`
    )
    expect(new Set(windows)).toEqual(
      new Set(["202509-202608", "202609-202610"])
    )
    expect(revalidated.flat()).toContain("/resources/gallium")
  })

  it.each([
    // 2026-12-15 23:59:59 KST
    ["2026-12-15T14:59:59Z", "2026-10-01"],
    // 2026-12-16 00:00 KST
    ["2026-12-15T15:00:00Z", "2026-11-01"],
  ])(
    "관세청 M월 값은 M+1월 16일(KST)부터 넣는다: %s에는 %s까지",
    async (now, last) => {
      const { run } = collect(
        {
          customsKr: [
            ["2026.09", "CN", 100_000, 100],
            ["2026.11", "CN", 100_000, 100],
          ],
        },
        { now: new Date(now) }
      )
      await run

      expect((await pricesOf("Ga")).at(-1)?.month).toBe(last)
    }
  )

  it("아직 공개일이 오지 않은 달의 관세청 자동 값은 지우고 상세를 다시 생성한다", async () => {
    const gallium = await resourceIdOf("Ga")
    await db.insert(schema.prices).values({
      resourceId: gallium,
      month: "2026-11-01",
      value: 815,
      source: "customs_kr",
      inputMethod: "auto",
      status: "confirmed",
    })

    const { run } = collect({ customsKr: [["2026.11", "CN", 100_000, 100]] })
    const report = await run

    expect(report.sources.at(-1)).toMatchObject({
      source: "customs_kr",
      revised: 1,
    })
    expect(await pricesOf("Ga")).toEqual([])
    expect(revalidated.flat()).toContain("/resources/gallium")
  })

  it("관세청 수입 단가는 전월 대비 50% 넘게 움직여도 보류하지 않는다", async () => {
    const { run } = collect(
      {
        customsKr: [
          ["2026.06", "TW", 270_000, 100],
          ["2026.11", "JP", 82_000, 100],
        ],
      },
      { now: new Date("2026-12-16T00:00:00Z") }
    )
    await run

    // 2,700 → 820: 70% 하락. 소량 샘플은 수입량 기준선이 거른다.
    expect(await pricesOf("Ga")).toEqual([
      { month: "2026-06-01", value: 2700, status: "confirmed" },
      { month: "2026-07-01", value: 2700, status: "confirmed" },
      { month: "2026-08-01", value: 2700, status: "confirmed" },
      { month: "2026-11-01", value: 820, status: "confirmed" },
    ])
  })

  it("관세청 키가 없으면 관세청만 건너뛰고 이유를 남긴다", async () => {
    const { run, calls } = collect({}, { customsKrKey: null })
    const report = await run

    expect(report.sources.at(-1)).toMatchObject({
      source: "customs_kr",
      outcome: "failed",
      message: "DATA_GO_KR_SERVICE_KEY is not set; customs_kr skipped",
    })
    expect(calls.some((url) => url.startsWith(CUSTOMS_KR_API))).toBe(false)
  })

  describe("시간 상한", () => {
    /** Pink Sheet 페이지가 끊길 때까지 응답하지 않고, 나머지는 fakeSources를 따른다. */
    function hangingPinkSheet(source: Source) {
      const fake = fakeSources(source)
      const fetch = (input: string | URL | Request, init?: RequestInit) =>
        String(input) === PINK_SHEET_PAGE_URL
          ? new Promise<Response>((_, reject) =>
              init?.signal?.addEventListener("abort", () =>
                reject(init.signal!.reason)
              )
            )
          : fake.fetch(input, init)
      return fetch as typeof globalThis.fetch
    }

    function collectWithin(
      source: Source,
      timeouts: NonNullable<Parameters<typeof collectPrices>[0]["timeouts"]>
    ) {
      return collectPrices(
        {
          fredApiKey: API_KEY,
          customsKrApiKey: "customs-key",
          now: new Date("2026-12-11T00:00:00Z"),
          fetch: hangingPinkSheet(source),
          revalidate: (paths) => revalidated.push(paths),
          timeouts,
        },
        db
      )
    }

    it("출처마다 상한이 따로 있어, 한 출처가 상한까지 걸려도 다음 출처는 제 상한을 쓴다", async () => {
      const report = await collectWithin(
        { fred: FRED_DECEMBER },
        {
          totalMs: 10_000,
          perSourceMs: {
            pink_sheet: 50,
            fred: 5_000,
            imf: 5_000,
            customs_kr: 5_000,
          },
        }
      )

      expect(report.sources.slice(0, 2)).toMatchObject([
        { source: "pink_sheet", outcome: "failed" },
        { source: "fred", outcome: "updated" },
      ])
    })

    it("전체 시간을 다 쓰면 남은 출처는 부르지 않고 시간 초과로 남긴다", async () => {
      const report = await collectWithin(
        { fred: FRED_DECEMBER },
        {
          totalMs: 50,
          perSourceMs: {
            pink_sheet: 5_000,
            fred: 5_000,
            imf: 5_000,
            customs_kr: 5_000,
          },
        }
      )

      expect(report.sources).toMatchObject([
        { source: "pink_sheet", outcome: "failed" },
        ...["fred", "imf", "customs_kr"].map((source) => ({
          source,
          outcome: "failed",
          message: expect.stringContaining("time budget"),
        })),
      ])
    })
  })
})
