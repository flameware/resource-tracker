import { aluminium } from "./aluminium"
import { BATTERY_LIGHT_METALS_CONTENT } from "./b-grade-battery"
import { RARE_EARTH_CONTENT } from "./b-grade-rare-earths"
import { TECH_ALLOY_PGM_CONTENT } from "./b-grade-tech-alloy-pgm"
import { MINOR_METALS_CONTENT } from "./c-to-a-minor-metals"
import { copper } from "./copper"
import { ENERGY_WOOD_FERTILIZER_CONTENT } from "./energy-wood-fertilizer"
import { gold } from "./gold"
import { GRAIN_SOFT_CONTENT } from "./grain-soft"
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
  ...ENERGY_WOOD_FERTILIZER_CONTENT,
  ...GRAIN_SOFT_CONTENT,
  ...BATTERY_LIGHT_METALS_CONTENT,
  ...RARE_EARTH_CONTENT,
  ...TECH_ALLOY_PGM_CONTENT,
  ...MINOR_METALS_CONTENT,
]
