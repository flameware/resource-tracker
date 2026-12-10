/**
 * 주기율표 칸 위치 계산. 18열 표준 배치이며, 란타넘족(57–71)과 악티늄족(89–103)은 본표 아래
 * 9·10행으로 뺀다. 본표 6·7행 3열은 그 두 줄을 가리키는 빈자리다.
 *
 * 시드(원소 자원의 grid_row, grid_col)와 주기율표 홈이 같은 함수를 쓴다.
 */
export type GridPosition = { row: number; col: number }

export const GRID_ROWS = 10
export const GRID_COLS = 18

/** 란타넘족·악티늄족 줄. 본표 행이 아니라 아래로 뺀 줄이다. */
export const F_BLOCK_ROWS = { lanthanides: 9, actinides: 10 } as const

export function gridPosition(atomicNumber: number): GridPosition {
  const z = atomicNumber
  if (!Number.isInteger(z) || z < 1 || z > 118) {
    throw new RangeError(`atomic number out of range: ${z}`)
  }

  if (z === 1) return { row: 1, col: 1 }
  if (z === 2) return { row: 1, col: 18 }

  // 2·3주기: s블록 2칸 뒤에 d블록 10칸을 건너뛰고 p블록 6칸.
  if (z <= 18) {
    const start = z <= 10 ? 3 : 11
    const row = z <= 10 ? 2 : 3
    const offset = z - start
    return { row, col: offset < 2 ? offset + 1 : offset + 11 }
  }

  // 4·5주기: 18칸을 꽉 채운다.
  if (z <= 36) return { row: 4, col: z - 18 }
  if (z <= 54) return { row: 5, col: z - 36 }

  // 6·7주기: s블록 2칸, f블록 15칸은 아래 줄, 나머지는 4열부터.
  if (z <= 86) return heavyPeriod(z, 55, 6, F_BLOCK_ROWS.lanthanides)
  return heavyPeriod(z, 87, 7, F_BLOCK_ROWS.actinides)
}

function heavyPeriod(
  z: number,
  start: number,
  row: number,
  fRow: number
): GridPosition {
  const offset = z - start
  if (offset < 2) return { row, col: offset + 1 }
  if (offset < 17) return { row: fRow, col: offset + 1 }
  return { row, col: offset - 13 }
}
