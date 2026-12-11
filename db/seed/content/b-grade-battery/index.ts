// B등급 배터리·경량 금속 4개 자원의 AI 초안 콘텐츠(#45). 생산국 비중은 USGS MCS 2026 표를 따른다.
import type { ContentSeed } from "../types"
import { cobalt } from "./cobalt"
import { lithium } from "./lithium"
import { magnesium } from "./magnesium"
import { manganese } from "./manganese"

export const BATTERY_LIGHT_METALS_CONTENT: readonly ContentSeed[] = [
  lithium,
  cobalt,
  manganese,
  magnesium,
]
