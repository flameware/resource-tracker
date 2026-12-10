/** 테스트 전용: 실제 FRED API 응답(PURANUSDM, 2026-12-10 확인)과 같은 모양의 작은 응답. */

export function seriesResponse(lastUpdated = "2026-12-01 10:58:36-06") {
  return {
    realtime_start: "2026-12-01",
    realtime_end: "2026-12-01",
    seriess: [
      {
        id: "PURANUSDM",
        title: "Global price of Uranium",
        observation_start: "1992-01-01",
        observation_end: "2026-10-01",
        frequency_short: "M",
        units: "U.S. Dollars per Pound",
        last_updated: lastUpdated,
      },
    ],
  }
}

export function observationsResponse(
  observations: { date: string; value: string }[]
) {
  return {
    realtime_start: "2026-12-10",
    realtime_end: "2026-12-10",
    units: "lin",
    file_type: "json",
    order_by: "observation_date",
    sort_order: "asc",
    count: observations.length,
    offset: 0,
    limit: 100000,
    observations: observations.map((o) => ({
      realtime_start: "2026-12-10",
      realtime_end: "2026-12-10",
      ...o,
    })),
  }
}

/** 시리즈가 시작하기 전의 "."(1991년)과 중간의 빈 달(1992-02)을 함께 담는다. */
export const URANIUM_OBSERVATIONS = [
  { date: "1991-11-01", value: "." },
  { date: "1991-12-01", value: "." },
  { date: "1992-01-01", value: "9.1" },
  { date: "1992-02-01", value: "." },
  { date: "1992-03-01", value: "8.75" },
  { date: "2026-08-01", value: "71.09474744380952" },
  { date: "2026-09-01", value: "72.47442565545455" },
  { date: "2026-10-01", value: "72.887620785" },
]

export const API_KEY = "abcdefghijklmnopqrstuvwxyz012345"

/** FRED 엔드포인트 경로(`series`, `series/observations`)별로 응답을 돌려주는 가짜 fetch. */
export function fakeFredFetch(routes: Record<string, () => Response>): {
  fetch: typeof globalThis.fetch
  calls: URL[]
} {
  const calls: URL[] = []
  const fetch = async (input: string | URL | Request) => {
    const url = new URL(String(input))
    calls.push(url)
    const route = routes[url.pathname.replace(/^\/fred\//, "")]
    if (!route) throw new Error(`unexpected ${url.pathname}`)
    return route()
  }
  return { fetch: fetch as typeof globalThis.fetch, calls }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}
