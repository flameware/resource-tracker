import type { ChangePeriod } from "./change-rate"
import { formatChange } from "./format"

/** 기간별 색 단계 경계(비율). 크기가 첫 값 이상이면 2단계, 둘째 값 이상이면 3단계. */
export const HEAT_SCALES: Record<ChangePeriod, readonly [number, number]> = {
  "1m": [0.03, 0.1],
  "1y": [0.1, 0.3],
  "5y": [0.25, 0.75],
}

export type HeatTone = "up" | "down" | "flat" | "none"
export type HeatStep = { tone: HeatTone; level: 0 | 1 | 2 | 3 }

export function heatStep(rate: number | null, period: ChangePeriod): HeatStep {
  if (rate === null) return { tone: "none", level: 0 }
  // 화면에 0.0%로 보이는 값에 색을 입히면 부호 없는 글자와 색이 어긋난다.
  if (formatChange(rate) === "0.0%") return { tone: "flat", level: 0 }
  const [mid, high] = HEAT_SCALES[period]
  const size = Math.abs(rate)
  return {
    tone: rate > 0 ? "up" : "down",
    level: size >= high ? 3 : size >= mid ? 2 : 1,
  }
}
