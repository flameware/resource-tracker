import { beforeEach, describe, expect, it } from "vitest"

import { resources, stocks } from "@/db/schema"
import { createTestDb, type TestDb } from "@/db/test-db"

import {
  addExposure,
  deleteExposure,
  listExposureResources,
  listExposures,
  setExposureReview,
  updateExposure,
  type ExposureInput,
} from "./exposures"

let db: TestDb
let lithium: number
let lsCorp: number

beforeEach(async () => {
  db = await createTestDb()
  ;[{ id: lithium }] = await db
    .insert(resources)
    .values({
      slug: "lithium",
      kind: "non_element",
      nameKo: "리튬",
      nameEn: "Lithium",
    })
    .returning({ id: resources.id })
  ;[{ id: lsCorp }] = await db
    .insert(stocks)
    .values({
      market: "KR",
      ticker: "006260",
      name: "LS",
      productType: "stock",
    })
    .returning({ id: stocks.id })
})

function input(overrides: Partial<ExposureInput> = {}): ExposureInput {
  return {
    resourceId: lithium,
    stockId: lsCorp,
    relation: "consumer",
    intensity: "high",
    rationale: "양극재 원가의 큰 몫",
    ...overrides,
  }
}

describe("addExposure", () => {
  it("근거 메모가 공백뿐이면 거부한다", async () => {
    const result = await addExposure(input({ rationale: "  \n " }), db)

    expect(result).toEqual({ ok: false, error: "근거 메모를 입력하세요." })
    expect(await listExposures(lithium, db)).toEqual([])
  })

  it("붙이면 초안으로 저장하고 자원 상세와 홈, 종목 목록과 종목 상세를 다시 생성하게 한다", async () => {
    const result = await addExposure(
      input({ rationale: "  원가 비중 큼 " }),
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: [
        "/",
        "/resources/lithium",
        "/search-index",
        "/stocks",
        "/stocks/kr/006260",
      ],
    })
    expect(await listExposures(lithium, db)).toMatchObject([
      {
        stockId: lsCorp,
        relation: "consumer",
        intensity: "high",
        rationale: "원가 비중 큼",
        reviewStatus: "draft",
        ticker: "006260",
      },
    ])
  })

  it("같은 종목을 같은 관계 유형으로 또 붙이면 거부한다", async () => {
    await addExposure(input(), db)

    const result = await addExposure(input({ intensity: "low" }), db)

    expect(result).toEqual({
      ok: false,
      error: "이 종목은 이미 같은 관계 유형으로 붙어 있습니다.",
    })
    expect(await listExposures(lithium, db)).toHaveLength(1)
  })

  it("같은 종목을 다른 관계 유형으로 붙이는 것은 허용한다", async () => {
    await addExposure(input({ relation: "consumer" }), db)

    const result = await addExposure(input({ relation: "producer" }), db)

    expect(result.ok).toBe(true)
    expect(
      (await listExposures(lithium, db)).map((e) => e.relation).sort()
    ).toEqual(["consumer", "producer"])
  })
})

describe("updateExposure", () => {
  beforeEach(async () => {
    await addExposure(input(), db)
  })

  it("노출도와 근거 메모를 고친다", async () => {
    const result = await updateExposure(
      input({ intensity: "low", rationale: "비중이 줄었다" }),
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: [
        "/",
        "/resources/lithium",
        "/search-index",
        "/stocks",
        "/stocks/kr/006260",
      ],
    })
    expect(await listExposures(lithium, db)).toMatchObject([
      { intensity: "low", rationale: "비중이 줄었다" },
    ])
  })

  it("근거 메모를 비우면 거부하고 그대로 둔다", async () => {
    const result = await updateExposure(input({ rationale: " " }), db)

    expect(result).toEqual({ ok: false, error: "근거 메모를 입력하세요." })
    expect(await listExposures(lithium, db)).toMatchObject([
      { rationale: "양극재 원가의 큰 몫" },
    ])
  })

  it("없는 노출은 고치지 못한다", async () => {
    const result = await updateExposure(input({ relation: "tracker" }), db)

    expect(result.ok).toBe(false)
  })
})

describe("setExposureReview", () => {
  beforeEach(async () => {
    await addExposure(input(), db)
  })

  it("초안을 검수 완료로, 다시 초안으로 바꾼다", async () => {
    const key = {
      resourceId: lithium,
      stockId: lsCorp,
      relation: "consumer",
    } as const

    expect(await setExposureReview(key, "reviewed", db)).toEqual({
      ok: true,
      revalidate: [
        "/",
        "/resources/lithium",
        "/search-index",
        "/stocks",
        "/stocks/kr/006260",
      ],
    })
    expect(await listExposures(lithium, db)).toMatchObject([
      { reviewStatus: "reviewed" },
    ])

    await setExposureReview(key, "draft", db)
    expect(await listExposures(lithium, db)).toMatchObject([
      { reviewStatus: "draft" },
    ])
  })
})

describe("listExposureResources", () => {
  it("자원마다 노출 수와 검수 전 노출 수를 센다", async () => {
    await addExposure(input({ relation: "consumer" }), db)
    await addExposure(input({ relation: "producer" }), db)
    await setExposureReview(
      { resourceId: lithium, stockId: lsCorp, relation: "producer" },
      "reviewed",
      db
    )
    await db.insert(resources).values({
      slug: "salt",
      kind: "non_element",
      nameKo: "소금",
      nameEn: "Salt",
    })

    expect(await listExposureResources(db)).toEqual([
      {
        id: lithium,
        slug: "lithium",
        nameKo: "리튬",
        exposureCount: 2,
        draftCount: 1,
      },
      {
        id: expect.any(Number),
        slug: "salt",
        nameKo: "소금",
        exposureCount: 0,
        draftCount: 0,
      },
    ])
  })
})

describe("deleteExposure", () => {
  it("노출 하나만 지운다", async () => {
    await addExposure(input({ relation: "consumer" }), db)
    await addExposure(input({ relation: "producer" }), db)

    const result = await deleteExposure(
      { resourceId: lithium, stockId: lsCorp, relation: "consumer" },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: [
        "/",
        "/resources/lithium",
        "/search-index",
        "/stocks",
        "/stocks/kr/006260",
      ],
    })
    expect(await listExposures(lithium, db)).toMatchObject([
      { relation: "producer" },
    ])
  })
})
