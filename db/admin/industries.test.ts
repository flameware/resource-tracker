import { beforeEach, describe, expect, it } from "vitest"

import { industries, resources, usages } from "@/db/schema"
import { createTestDb, type TestDb } from "@/db/test-db"

import { listIndustries, updateIndustry } from "./industries"

let db: TestDb
let battery: number

beforeEach(async () => {
  db = await createTestDb()
  ;[{ id: battery }] = await db
    .insert(industries)
    .values({ slug: "battery", nameKo: "배터리", description: null })
    .returning({ id: industries.id })
})

describe("updateIndustry", () => {
  it("이름과 설명을 고치고 이 산업을 쓰는 자원 상세를 다시 생성하게 한다", async () => {
    const [{ id: lithium }] = await db
      .insert(resources)
      .values({
        slug: "lithium",
        kind: "non_element",
        nameKo: "리튬",
        nameEn: "Lithium",
      })
      .returning({ id: resources.id })
    await db.insert(usages).values({
      resourceId: lithium,
      industryId: battery,
      share: 80,
      year: 2025,
    })

    const result = await updateIndustry(
      battery,
      { nameKo: " 2차전지 ", description: " 전기차·ESS용 " },
      db
    )

    expect(result).toEqual({
      ok: true,
      revalidate: ["/", "/resources/lithium"],
    })
    expect(await listIndustries(db)).toMatchObject([
      {
        id: battery,
        slug: "battery",
        nameKo: "2차전지",
        description: "전기차·ESS용",
      },
    ])
  })

  it("설명을 비우면 설명 없음으로 둔다", async () => {
    await updateIndustry(battery, { nameKo: "배터리", description: "  " }, db)

    expect(await listIndustries(db)).toMatchObject([{ description: null }])
  })

  it("이름을 비우면 거부한다", async () => {
    expect(
      await updateIndustry(battery, { nameKo: " ", description: "" }, db)
    ).toEqual({ ok: false, error: "산업 이름을 입력하세요." })
    expect(await listIndustries(db)).toMatchObject([{ nameKo: "배터리" }])
  })
})
