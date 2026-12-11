// 비원소 에너지·목재·비료 6개 자원의 콘텐츠(#35). 다른 그룹과 같은 목록을 고치지 않도록 따로 묶는다.
import { coal } from "./coal"
import { crudeOil } from "./crude-oil"
import { dap } from "./dap"
import { naturalGas } from "./natural-gas"
import { timber } from "./timber"
import type { ContentSeed } from "./types"
import { urea } from "./urea"

export const ENERGY_WOOD_FERTILIZER_CONTENT: readonly ContentSeed[] = [
  crudeOil,
  naturalGas,
  coal,
  timber,
  urea,
  dap,
]
