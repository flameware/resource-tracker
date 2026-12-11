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
  // 곡물·소프트(#36). 사료 외 곡물 소비를 USDA가 한 칸(FSI)으로 묶어 내므로 그대로 둔다.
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
] as const satisfies readonly {
  slug: string
  nameKo: string
  description?: string
}[]

export type IndustrySlug = (typeof INDUSTRIES)[number]["slug"]
