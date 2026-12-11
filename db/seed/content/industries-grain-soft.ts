// 곡물·소프트 콘텐츠(#36)가 더하는 산업. 다른 그룹과 같은 파일을 고치지 않도록 따로 둔다.
// 사료 외 곡물 소비는 USDA가 한 칸(FSI)으로 묶어 내므로 그대로 둔다.
export const GRAIN_SOFT_INDUSTRIES = [
  { slug: "feed", nameKo: "사료" },
  {
    slug: "food-industrial",
    nameKo: "식용·산업용",
    description: "식용·종자·전분·바이오에탄올 등 사료 외 소비(USDA FSI)",
  },
  { slug: "food", nameKo: "식품·음료", description: "먹고 마시는 소비" },
  {
    slug: "oilseed-crushing",
    nameKo: "착유",
    description: "기름을 짜고 남은 박은 사료로 쓴다",
  },
  { slug: "textiles", nameKo: "섬유", description: "방적·직물·의류" },
  { slug: "tires", nameKo: "타이어" },
] as const
