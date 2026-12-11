/**
 * A등급 자원 13개의 공부 콘텐츠 초안(AI 작성, 관리자 검수 전). 파일 하나가 자원 하나이고 파일
 * 이름은 자원 slug다. 검토는 git diff로 한다.
 */
import { aluminium } from "./aluminium"
import { copper } from "./copper"
import { gold } from "./gold"
import { iron } from "./iron"
import { lead } from "./lead"
import { nickel } from "./nickel"
import { phosphorus } from "./phosphorus"
import { platinum } from "./platinum"
import { potassium } from "./potassium"
import { silver } from "./silver"
import { tin } from "./tin"
import type { ContentSeed } from "./types"
import { uranium } from "./uranium"
import { zinc } from "./zinc"

export const CONTENT: readonly ContentSeed[] = [
  aluminium,
  copper,
  lead,
  tin,
  nickel,
  zinc,
  gold,
  silver,
  platinum,
  iron,
  potassium,
  phosphorus,
  uranium,
]
