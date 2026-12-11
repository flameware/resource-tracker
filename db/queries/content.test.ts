import { beforeEach, describe, expect, it } from "vitest"

import type { ContentInput } from "@/lib/content-form"

import { createTestDb, type TestDb } from "../test-db"
import { industries, resources } from "../schema"
import {
  getResourceContent,
  listIndustries,
  listResourcesForReview,
  saveResourceContent,
  setReviewStatus,
} from "./content"
import { getResource } from "./resources"

const EMPTY: ContentInput = {
  summary: null,
  priceDrivers: null,
  notInvestableReason: null,
  productions: [],
  usages: [],
}

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
  await db.insert(resources).values([
    {
      slug: "copper",
      kind: "element",
      nameKo: "구리",
      nameEn: "Copper",
      symbol: "Cu",
      atomicNumber: 29,
      gridRow: 4,
      gridCol: 11,
      grade: "A",
      reviewStatus: "reviewed",
    },
    {
      slug: "lithium",
      kind: "element",
      nameKo: "리튬",
      nameEn: "Lithium",
      symbol: "Li",
      atomicNumber: 3,
      gridRow: 2,
      gridCol: 1,
      grade: "B",
    },
    {
      slug: "wheat",
      kind: "non_element",
      nameKo: "밀",
      nameEn: "Wheat",
      grade: "A",
    },
  ])
  await db.insert(industries).values([
    { slug: "wire", nameKo: "전선" },
    { slug: "battery", nameKo: "2차전지" },
  ])
})

async function industryId(slug: string) {
  const all = await listIndustries(db)
  return all.find((i) => i.slug === slug)!.id
}

describe("listResourcesForReview", () => {
  it("초안을 먼저, 그 안에서는 원자번호 순(비원소는 뒤)으로 보여준다", async () => {
    const rows = await listResourcesForReview({}, db)
    expect(rows.map((r) => [r.slug, r.reviewStatus])).toEqual([
      ["lithium", "draft"],
      ["wheat", "draft"],
      ["copper", "reviewed"],
    ])
  })

  it("등급과 검수 상태로 거른다", async () => {
    expect(
      (await listResourcesForReview({ grade: "A" }, db)).map((r) => r.slug)
    ).toEqual(["wheat", "copper"])
    expect(
      (
        await listResourcesForReview({ grade: "A", reviewStatus: "draft" }, db)
      ).map((r) => r.slug)
    ).toEqual(["wheat"])
  })
})

describe("saveResourceContent", () => {
  it("글과 비중을 저장하고, 상세 페이지가 그 내용을 읽는다", async () => {
    const wire = await industryId("wire")
    const result = await saveResourceContent(
      "copper",
      {
        summary: "전기를 잘 통한다.",
        priceDrivers: "중국 수요",
        notInvestableReason: null,
        productions: [
          { countryCode: "CL", share: 23, year: 2024 },
          { countryCode: "PE", share: 11, year: 2024 },
          { countryCode: "CL", share: 27, year: 2023 },
        ],
        usages: [{ industry: { id: wire }, share: 60, year: 2024 }],
      },
      db
    )
    expect(result).toEqual({
      ok: true,
      revalidate: ["/", "/resources/copper"],
    })

    const detail = await getResource("copper", db)
    expect(detail).toMatchObject({
      summary: "전기를 잘 통한다.",
      priceDrivers: "중국 수요",
      notInvestableReason: null,
      productions: {
        year: 2024,
        rows: expect.arrayContaining([
          { countryCode: "CL", share: 23, year: 2024 },
          { countryCode: "PE", share: 11, year: 2024 },
        ]),
      },
      usages: {
        year: 2024,
        rows: [expect.objectContaining({ slug: "wire", share: 60 })],
      },
    })

    const content = await getResourceContent("copper", db)
    expect(content?.productions).toHaveLength(3)
  })

  it("다시 저장하면 빠진 비중은 지운다", async () => {
    const wire = await industryId("wire")
    await saveResourceContent(
      "copper",
      {
        ...EMPTY,
        productions: [{ countryCode: "CL", share: 23, year: 2024 }],
        usages: [{ industry: { id: wire }, share: 60, year: 2024 }],
      },
      db
    )
    await saveResourceContent(
      "copper",
      { ...EMPTY, productions: [{ countryCode: "PE", share: 11, year: 2024 }] },
      db
    )

    const content = await getResourceContent("copper", db)
    expect(content?.productions).toEqual([
      { countryCode: "PE", share: 11, year: 2024 },
    ])
    expect(content?.usages).toEqual([])
  })

  it("새 산업을 만들어 용도에 연결한다", async () => {
    await saveResourceContent(
      "copper",
      {
        ...EMPTY,
        usages: [
          {
            industry: { nameKo: "데이터센터", slug: "data-center" },
            share: 5,
            year: 2024,
          },
        ],
      },
      db
    )

    expect((await listIndustries(db)).map((i) => i.slug)).toContain(
      "data-center"
    )
    const content = await getResourceContent("copper", db)
    expect(content?.usages).toEqual([
      expect.objectContaining({
        industrySlug: "data-center",
        share: 5,
        year: 2024,
      }),
    ])
  })

  it("새 산업의 slug가 이미 있으면 아무것도 저장하지 않는다", async () => {
    const result = await saveResourceContent(
      "copper",
      {
        ...EMPTY,
        summary: "바뀌면 안 된다",
        usages: [
          { industry: { nameKo: "전선2", slug: "wire" }, share: 5, year: 2024 },
        ],
      },
      db
    )
    expect(result).toEqual({
      ok: false,
      error: "산업 slug 'wire'는 이미 있습니다. 목록에서 고르세요.",
    })
    expect((await getResourceContent("copper", db))?.summary).toBeNull()
  })

  it("검수 완료 자원을 고쳐도 검수 상태는 그대로 둔다", async () => {
    await saveResourceContent("copper", { ...EMPTY, summary: "고침" }, db)
    expect((await getResourceContent("copper", db))?.reviewStatus).toBe(
      "reviewed"
    )
  })

  it("없는 자원이면 저장하지 않는다", async () => {
    expect(await saveResourceContent("nope", EMPTY, db)).toEqual({
      ok: false,
      error: "자원을 찾지 못했습니다.",
    })
  })
})

describe("setReviewStatus", () => {
  it("검수 완료로 바꾸고, 다시 초안으로 돌린다", async () => {
    expect(await setReviewStatus("lithium", "reviewed", db)).toMatchObject({
      ok: true,
    })
    expect((await getResourceContent("lithium", db))?.reviewStatus).toBe(
      "reviewed"
    )
    expect(await setReviewStatus("lithium", "draft", db)).toMatchObject({
      ok: true,
    })
    expect((await getResourceContent("lithium", db))?.reviewStatus).toBe(
      "draft"
    )
  })

  it("없는 자원이면 거부한다", async () => {
    expect(await setReviewStatus("nope", "reviewed", db)).toMatchObject({
      ok: false,
    })
  })
})
