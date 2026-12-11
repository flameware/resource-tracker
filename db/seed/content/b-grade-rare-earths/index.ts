// 희토류 4개 자원의 AI 초안 콘텐츠(#46). 생산국 비중은 USGS 희토류 합계(REO), 용도와 정제 집중은 IEA를 따른다.
import type { ContentSeed } from "../types"
import { dysprosium } from "./dysprosium"
import { neodymium } from "./neodymium"
import { praseodymium } from "./praseodymium"
import { terbium } from "./terbium"

export const RARE_EARTH_CONTENT: readonly ContentSeed[] = [
  praseodymium,
  neodymium,
  terbium,
  dysprosium,
]
