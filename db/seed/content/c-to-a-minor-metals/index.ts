// 인듐·안티몬·니오븀·게르마늄의 AI 초안 콘텐츠(#60). 가격은 관세청 한국 수입 단가(CIF)로 #59가 붙인다.
import type { ContentSeed } from "../types"
import { antimony } from "./antimony"
import { germanium } from "./germanium"
import { indium } from "./indium"
import { niobium } from "./niobium"

export const MINOR_METALS_CONTENT: readonly ContentSeed[] = [
  indium,
  antimony,
  niobium,
  germanium,
]
