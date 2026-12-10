import type { ChangePeriod } from "./change-rate"
import { formatChange } from "./format"

/** 기간별 색 단계 경계(비율). 크기가 첫 값 이상이면 2단계, 둘째 값 이상이면 3단계. */
export const HEAT_SCALES: Record<ChangePeriod, readonly [number, number]> = {
  "1m": [0.03, 0.1],
  "1y": [0.1, 0.3],
  "5y": [0.25, 0.75],
}

export type HeatTone = "up" | "down" | "flat" | "none"
export type HeatStep =
  | { tone: "up" | "down"; level: 1 | 2 | 3 }
  | { tone: "flat" | "none"; level: 0 }

export function changeTone(rate: number | null): HeatTone {
  if (rate === null) return "none"
  // 화면에 0.0%로 보이는 값에 색을 입히면 부호 없는 글자와 색이 어긋난다.
  if (formatChange(rate) === "0.0%") return "flat"
  return rate > 0 ? "up" : "down"
}

export function heatStep(rate: number | null, period: ChangePeriod): HeatStep {
  const tone = changeTone(rate)
  if (tone === "none" || tone === "flat") return { tone, level: 0 }
  const [mid, high] = HEAT_SCALES[period]
  const size = Math.abs(rate!)
  return { tone, level: size >= high ? 3 : size >= mid ? 2 : 1 }
}
