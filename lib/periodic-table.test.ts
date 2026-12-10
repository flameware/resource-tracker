import { describe, expect, it } from "vitest"

import { gridPosition } from "./periodic-table"

describe("gridPosition", () => {
  it.each([
    [1, 1, 1], // H
    [2, 1, 18], // He
    [3, 2, 1], // Li
    [4, 2, 2], // Be
    [5, 2, 13], // B
    [10, 2, 18], // Ne
    [13, 3, 13], // Al
    [26, 4, 8], // Fe
    [29, 4, 11], // Cu
    [36, 4, 18], // Kr
    [46, 5, 10], // Pd
    [56, 6, 2], // Ba
    [57, 9, 3], // La
    [71, 9, 17], // Lu
    [72, 6, 4], // Hf
    [79, 6, 11], // Au
    [86, 6, 18], // Rn
    [88, 7, 2], // Ra
    [89, 10, 3], // Ac
    [92, 10, 6], // U
    [103, 10, 17], // Lr
    [104, 7, 4], // Rf
    [118, 7, 18], // Og
  ])("원자번호 %i → %i행 %i열", (z, row, col) => {
    expect(gridPosition(z)).toEqual({ row, col })
  })

  it("118개 원소가 서로 다른 칸에 놓인다", () => {
    const cells = new Set<string>()
    for (let z = 1; z <= 118; z++) {
      const { row, col } = gridPosition(z)
      cells.add(`${row}:${col}`)
    }
    expect(cells.size).toBe(118)
  })

  it("본표 6·7행 3열은 비어 있다(란타넘족·악티늄족 자리)", () => {
    const cells = Array.from({ length: 118 }, (_, i) => gridPosition(i + 1))
    expect(cells.some((c) => c.row === 6 && c.col === 3)).toBe(false)
    expect(cells.some((c) => c.row === 7 && c.col === 3)).toBe(false)
  })

  it("범위를 벗어난 원자번호는 거부한다", () => {
    expect(() => gridPosition(0)).toThrow(RangeError)
    expect(() => gridPosition(119)).toThrow(RangeError)
    expect(() => gridPosition(1.5)).toThrow(RangeError)
  })
})
