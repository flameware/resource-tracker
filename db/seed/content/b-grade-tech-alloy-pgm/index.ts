// 기술·합금·백금족 금속 6개 자원의 AI 초안 콘텐츠(#47). 생산국은 USGS MCS 2026(로듐만 Johnson Matthey)을 따른다.
import type { ContentSeed } from "../types"
import { gallium } from "./gallium"
import { molybdenum } from "./molybdenum"
import { palladium } from "./palladium"
import { rhodium } from "./rhodium"
import { silicon } from "./silicon"
import { tungsten } from "./tungsten"

export const TECH_ALLOY_PGM_CONTENT: readonly ContentSeed[] = [
  gallium,
  silicon,
  molybdenum,
  tungsten,
  palladium,
  rhodium,
]
