import { describe, expect, it } from "vitest"

import { fetchFredObservations, fetchFredUpdatedOn, FredError } from "./fred"
import {
  API_KEY,
  fakeFredFetch,
  json,
  observationsResponse,
  seriesResponse,
  URANIUM_OBSERVATIONS,
} from "./fred.fixture"

describe("FRED 시리즈", () => {
  it("관측값을 월 가격으로 바꾸고 시리즈 마지막 갱신일을 돌려준다", async () => {
    const { fetch, calls } = fakeFredFetch({
      series: () => json(seriesResponse()),
      "series/observations": () =>
        json(observationsResponse(URANIUM_OBSERVATIONS)),
    })

    const series = {
      updatedOn: await fetchFredUpdatedOn("PURANUSDM", API_KEY, fetch),
      values: await fetchFredObservations("PURANUSDM", API_KEY, fetch),
    }

    expect(series).toEqual({
      updatedOn: "2026-12-01",
      values: [
        { month: "1992-01-01", value: 9.1 },
        { month: "1992-02-01", value: null },
        { month: "1992-03-01", value: 8.75 },
        { month: "2026-08-01", value: 71.09474744380952 },
        { month: "2026-09-01", value: 72.47442565545455 },
        { month: "2026-10-01", value: 72.887620785 },
      ],
    })
    for (const url of calls) {
      expect(url.origin).toBe("https://api.stlouisfed.org")
      expect(url.searchParams.get("series_id")).toBe("PURANUSDM")
      expect(url.searchParams.get("file_type")).toBe("json")
    }
  })

  it("갱신 시각은 UTC 날짜로 바꾼다", async () => {
    const { fetch } = fakeFredFetch({
      series: () => json(seriesResponse("2026-12-01 20:15:00-06")),
      "series/observations": () => json(observationsResponse([])),
    })

    expect(await fetchFredUpdatedOn("PURANUSDM", API_KEY, fetch)).toBe(
      "2026-12-02"
    )
  })

  it("FRED 오류는 error_message로 실패하고 키를 드러내지 않는다", async () => {
    const { fetch } = fakeFredFetch({
      series: () =>
        json(
          {
            error_code: 400,
            error_message: "Bad Request.  The series does not exist.",
          },
          400
        ),
      "series/observations": () => json(observationsResponse([])),
    })

    const error = await fetchFredUpdatedOn("NOPE", API_KEY, fetch).catch(
      (e: unknown) => e
    )

    expect(error).toBeInstanceOf(FredError)
    expect((error as Error).message).toMatch(/series does not exist/)
    expect((error as Error).message).not.toContain(API_KEY)
  })

  it("관측 날짜가 그 달 1일이 아니면 실패한다", async () => {
    const { fetch } = fakeFredFetch({
      series: () => json(seriesResponse()),
      "series/observations": () =>
        json(observationsResponse([{ date: "2026-10-15", value: "1" }])),
    })

    await expect(
      fetchFredObservations("PURANUSDM", API_KEY, fetch)
    ).rejects.toThrow(/2026-10-15/)
  })
})
