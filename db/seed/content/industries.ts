import { BATTERY_LIGHT_METALS_INDUSTRIES } from "./industries-battery-light-metals"
import { ENERGY_INDUSTRIES } from "./industries-energy"
import { GRAIN_SOFT_INDUSTRIES } from "./industries-grain-soft"
import { MINOR_METALS_INDUSTRIES } from "./industries-minor-metals"
import { RARE_EARTH_INDUSTRIES } from "./industries-rare-earths"
import { TECH_ALLOY_PGM_INDUSTRIES } from "./industries-tech-alloy-pgm"

export const INDUSTRIES = [
  { slug: "construction", nameKo: "건설" },
  {
    slug: "transportation",
    nameKo: "운송장비",
    description: "자동차·항공기·선박·철도",
  },
  {
    slug: "electrical",
    nameKo: "전기·전력",
    description: "전선·전력망·전기설비",
  },
  { slug: "electronics", nameKo: "전자", description: "반도체·전자부품" },
  { slug: "packaging", nameKo: "포장재", description: "캔·호일" },
  { slug: "machinery", nameKo: "기계·설비" },
  { slug: "consumer-goods", nameKo: "소비재", description: "가전·생활용품" },
  { slug: "batteries", nameKo: "배터리", description: "납축전지·2차전지" },
  { slug: "stainless-steel", nameKo: "스테인리스강" },
  { slug: "alloys", nameKo: "합금", description: "특수합금·비철 합금" },
  {
    slug: "plating",
    nameKo: "도금",
    description: "아연도금·주석도금 강판 등 표면 처리",
  },
  { slug: "die-casting", nameKo: "다이캐스팅" },
  { slug: "brass", nameKo: "황동·청동" },
  { slug: "chemicals", nameKo: "화학", description: "화학제품·촉매·안료" },
  { slug: "solder", nameKo: "솔더", description: "전자제품 납땜 재료" },
  { slug: "jewelry", nameKo: "장신구", description: "귀금속 장신구·은식기" },
  { slug: "investment", nameKo: "투자 수요", description: "골드바·코인·ETF" },
  { slug: "central-banks", nameKo: "중앙은행 보유" },
  { slug: "solar", nameKo: "태양광" },
  { slug: "autocatalysts", nameKo: "자동차 배기 촉매" },
  {
    slug: "industrial",
    nameKo: "산업용",
    description: "화학·유리·석유 정제·의료 등",
  },
  { slug: "steel", nameKo: "철강" },
  { slug: "fertilizer", nameKo: "비료" },
  { slug: "nuclear-power", nameKo: "원자력 발전" },
  { slug: "ceramics-glass", nameKo: "세라믹·유리" },
  ...ENERGY_INDUSTRIES,
  ...GRAIN_SOFT_INDUSTRIES,
  ...BATTERY_LIGHT_METALS_INDUSTRIES,
  ...RARE_EARTH_INDUSTRIES,
  ...TECH_ALLOY_PGM_INDUSTRIES,
  ...MINOR_METALS_INDUSTRIES,
] as const satisfies readonly {
  slug: string
  nameKo: string
  description?: string
}[]

export type IndustrySlug = (typeof INDUSTRIES)[number]["slug"]
