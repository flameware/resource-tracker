import { describe, expect, it } from "vitest"

import { parseContentForm } from "./content-form"

function form(fields: {
  summary?: string
  priceDrivers?: string
  notInvestableReason?: string
  productions?: unknown
  usages?: unknown
}): FormData {
  const data = new FormData()
  data.set("summary", fields.summary ?? "")
  data.set("priceDrivers", fields.priceDrivers ?? "")
  data.set("notInvestableReason", fields.notInvestableReason ?? "")
  data.set("productions", JSON.stringify(fields.productions ?? []))
  data.set("usages", JSON.stringify(fields.usages ?? []))
  return data
}

describe("parseContentForm", () => {
  it("글은 앞뒤 공백을 걷고, 비어 있으면 null로 둔다", () => {
    const result = parseContentForm(
      form({ summary: "  전기를 잘 통한다.  ", priceDrivers: "   " })
    )
    expect(result).toEqual({
      ok: true,
      value: {
        summary: "전기를 잘 통한다.",
        priceDrivers: null,
        notInvestableReason: null,
        productions: [],
        usages: [],
      },
    })
  })

  it("생산국 비중과 용도 비중(기존 산업, 새 산업)을 읽는다", () => {
    const result = parseContentForm(
      form({
        productions: [
          { countryCode: "cl", share: "23.5", year: "2024" },
          { countryCode: "PE", share: 11, year: 2024 },
        ],
        usages: [
          { industry: { id: 3 }, share: 60, year: 2023 },
          {
            industry: { nameKo: " 데이터센터 ", slug: "data-center" },
            share: 5,
            year: 2023,
          },
        ],
      })
    )
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        productions: [
          { countryCode: "CL", share: 23.5, year: 2024 },
          { countryCode: "PE", share: 11, year: 2024 },
        ],
        usages: [
          { industry: { id: 3 }, share: 60, year: 2023 },
          {
            industry: { nameKo: "데이터센터", slug: "data-center" },
            share: 5,
            year: 2023,
          },
        ],
      }),
    })
  })

  it.each([
    ["0", 0],
    ["음수", -1],
    ["100 초과", 100.1],
    ["숫자가 아님", "많음"],
  ])("비중이 %s이면 저장하지 않는다", (_, share) => {
    const result = parseContentForm(
      form({ productions: [{ countryCode: "CL", share, year: 2024 }] })
    )
    expect(result).toEqual({
      ok: false,
      errors: ["생산국 비중은 0보다 크고 100 이하여야 합니다."],
    })
  })

  it("비중 100은 받는다", () => {
    const result = parseContentForm(
      form({ usages: [{ industry: { id: 1 }, share: 100, year: 2024 }] })
    )
    expect(result.ok).toBe(true)
  })

  it("같은 기준 연도의 생산국 비중 합이 100을 넘으면 저장하지 않는다", () => {
    const result = parseContentForm(
      form({
        productions: [
          { countryCode: "CL", share: 60, year: 2024 },
          { countryCode: "PE", share: 41, year: 2024 },
          { countryCode: "CN", share: 50, year: 2023 },
        ],
      })
    )
    expect(result).toEqual({
      ok: false,
      errors: ["2024년 생산국 비중의 합이 100을 넘습니다(101)."],
    })
  })

  it("연도가 다르면 합을 따로 본다", () => {
    const result = parseContentForm(
      form({
        usages: [
          { industry: { id: 1 }, share: 70, year: 2023 },
          { industry: { id: 1 }, share: 70, year: 2024 },
        ],
      })
    )
    expect(result.ok).toBe(true)
  })

  it("소수 비중의 합은 반올림 오차로 100을 넘지 않는다", () => {
    const result = parseContentForm(
      form({
        usages: [
          { industry: { id: 1 }, share: 33.3, year: 2024 },
          { industry: { id: 2 }, share: 33.3, year: 2024 },
          { industry: { id: 3 }, share: 33.4, year: 2024 },
        ],
      })
    )
    expect(result.ok).toBe(true)
  })

  it("같은 기준 연도의 용도 비중 합이 100을 넘으면 저장하지 않는다", () => {
    const result = parseContentForm(
      form({
        usages: [
          { industry: { id: 1 }, share: 80, year: 2024 },
          {
            industry: { nameKo: "새 산업", slug: "new" },
            share: 30,
            year: 2024,
          },
        ],
      })
    )
    expect(result).toEqual({
      ok: false,
      errors: ["2024년 용도 비중의 합이 100을 넘습니다(110)."],
    })
  })

  it("같은 연도에 같은 나라나 같은 산업을 두 번 적으면 저장하지 않는다", () => {
    const result = parseContentForm(
      form({
        productions: [
          { countryCode: "CL", share: 10, year: 2024 },
          { countryCode: "cl", share: 10, year: 2024 },
        ],
        usages: [
          { industry: { id: 1 }, share: 10, year: 2024 },
          { industry: { id: 1 }, share: 10, year: 2024 },
        ],
      })
    )
    expect(result).toEqual({
      ok: false,
      errors: [
        "2024년 생산국 CL이 두 번 있습니다.",
        "2024년 용도에 같은 산업이 두 번 있습니다.",
      ],
    })
  })

  it.each([
    [
      "나라 코드",
      { countryCode: "Chile", share: 10, year: 2024 },
      "나라 코드는 두 글자(ISO 3166-1)로 적습니다.",
    ],
    [
      "기준 연도",
      { countryCode: "CL", share: 10, year: "작년" },
      "기준 연도가 올바르지 않습니다.",
    ],
  ])("%s가 잘못되면 저장하지 않는다", (_, row, message) => {
    expect(parseContentForm(form({ productions: [row] }))).toEqual({
      ok: false,
      errors: [message],
    })
  })

  it.each([
    ["산업을 고르지 않음", {}],
    ["새 산업 이름이 비어 있음", { nameKo: " ", slug: "x" }],
    ["새 산업 slug가 영문 소문자가 아님", { nameKo: "전선", slug: "전선" }],
  ])("용도의 %s이면 저장하지 않는다", (_, industry) => {
    const result = parseContentForm(
      form({ usages: [{ industry, share: 10, year: 2024 }] })
    )
    expect(result).toEqual({
      ok: false,
      errors: [
        "용도마다 산업을 고르거나, 새 산업의 이름과 slug(영문 소문자·숫자·하이픈)를 적습니다.",
      ],
    })
  })

  it("비중 목록이 JSON이 아니면 저장하지 않는다", () => {
    const data = form({})
    data.set("productions", "{")
    expect(parseContentForm(data)).toEqual({
      ok: false,
      errors: ["생산국 비중을 읽지 못했습니다."],
    })
  })
})
