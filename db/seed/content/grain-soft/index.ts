// 곡물·소프트 9개 자원의 AI 초안 콘텐츠(#36). 생산국 비중은 USDA PSD·ICCO·FAO 표를 따른다.
import type { ContentSeed } from "../types"
import { cocoa } from "./cocoa"
import { coffee } from "./coffee"
import { corn } from "./corn"
import { cotton } from "./cotton"
import { rice } from "./rice"
import { rubber } from "./rubber"
import { soybeans } from "./soybeans"
import { sugar } from "./sugar"
import { wheat } from "./wheat"

export const GRAIN_SOFT_CONTENT: readonly ContentSeed[] = [
  wheat,
  corn,
  soybeans,
  rice,
  sugar,
  coffee,
  cocoa,
  cotton,
  rubber,
]
