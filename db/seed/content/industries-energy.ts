// 에너지·목재·비료 콘텐츠(#35)가 더하는 산업. 다른 그룹과 같은 파일을 고치지 않도록 따로 둔다.
export const ENERGY_INDUSTRIES = [
  { slug: "power-generation", nameKo: "발전", description: "전력·열 생산" },
  {
    slug: "transport-fuel",
    nameKo: "수송 연료",
    description: "자동차·항공·선박 연료",
  },
  {
    slug: "buildings",
    nameKo: "건물 냉난방",
    description: "가정·상업용 난방·취사",
  },
  { slug: "pulp-paper", nameKo: "펄프·제지" },
  { slug: "bioenergy", nameKo: "바이오에너지", description: "땔감·목재 펠릿" },
] as const
