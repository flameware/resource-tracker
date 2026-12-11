/**
 * 원소 자원의 카테고리와 등급·가격 지표(#4).
 *
 * 카테고리는 두 층이다. 투자 카테고리(귀금속, 산업금속 …)에 드는 원소는 그것이 주 카테고리이고,
 * 들지 않는 원소는 화학 분류(비활성 기체, 할로젠 …)를 주 카테고리로 받는다. 모바일의
 * '카테고리별 목록'이 주 카테고리를 기준으로 118개를 모두 보여줘야 하기 때문이다.
 *
 * 등급은 PRD '데이터 출처'의 결론을 따른다. 여기 없는 원소는 C등급이다. 자동 수집 출처와
 * 시리즈 이름(price_source, price_series)은 2단계 수집기가 출처 파일의 열 이름을 확인하면서 채운다.
 */
import type { Grade, PriceSource } from "../schema"

export type CategorySeed = { slug: string; nameKo: string; sortOrder: number }

export const CATEGORIES = [
  // 투자 카테고리
  { slug: "precious", nameKo: "귀금속", sortOrder: 10 },
  { slug: "industrial", nameKo: "산업금속", sortOrder: 20 },
  { slug: "battery", nameKo: "배터리 금속", sortOrder: 30 },
  { slug: "rare-earth", nameKo: "희토류", sortOrder: 40 },
  { slug: "tech", nameKo: "기술 금속", sortOrder: 50 },
  { slug: "fertilizer", nameKo: "비료 원료", sortOrder: 60 },
  { slug: "nuclear", nameKo: "핵연료", sortOrder: 70 },
  // 화학 분류(투자 카테고리에 들지 않는 원소의 주 카테고리)
  { slug: "alkali", nameKo: "알칼리 금속", sortOrder: 110 },
  { slug: "alkaline-earth", nameKo: "알칼리 토금속", sortOrder: 120 },
  { slug: "other-metal", nameKo: "기타 금속", sortOrder: 130 },
  { slug: "metalloid", nameKo: "준금속", sortOrder: 140 },
  { slug: "nonmetal", nameKo: "비금속", sortOrder: 150 },
  { slug: "halogen", nameKo: "할로젠", sortOrder: 160 },
  { slug: "noble-gas", nameKo: "비활성 기체", sortOrder: 170 },
  { slug: "radioactive", nameKo: "방사성·인공 원소", sortOrder: 180 },
] as const satisfies readonly CategorySeed[]

export type CategorySlug = (typeof CATEGORIES)[number]["slug"]

const REE = [
  "Sc",
  "Y",
  "La",
  "Ce",
  "Pr",
  "Nd",
  "Pm",
  "Sm",
  "Eu",
  "Gd",
  "Tb",
  "Dy",
  "Ho",
  "Er",
  "Tm",
  "Yb",
  "Lu",
]
const SUPERHEAVY = [
  "Np",
  "Pu",
  "Am",
  "Cm",
  "Bk",
  "Cf",
  "Es",
  "Fm",
  "Md",
  "No",
  "Lr",
  "Rf",
  "Db",
  "Sg",
  "Bh",
  "Hs",
  "Mt",
  "Ds",
  "Rg",
  "Cn",
  "Nh",
  "Fl",
  "Mc",
  "Lv",
  "Ts",
  "Og",
]

/** 원소 기호 → [주 카테고리, ...보조 카테고리]. 118개 원소가 모두 있어야 한다(테스트가 확인). */
export const ELEMENT_CATEGORIES: Record<string, readonly CategorySlug[]> = {
  // 귀금속
  Au: ["precious"],
  Ag: ["precious"],
  Pt: ["precious", "industrial"],
  Pd: ["precious", "industrial"],
  Rh: ["precious"],
  Ir: ["precious"],
  Ru: ["precious"],
  Os: ["precious"],
  // 산업금속
  Al: ["industrial"],
  Cu: ["industrial"],
  Zn: ["industrial"],
  Pb: ["industrial"],
  Sn: ["industrial"],
  Ni: ["industrial", "battery"],
  Fe: ["industrial"],
  Mo: ["industrial"],
  W: ["industrial"],
  Mn: ["industrial", "battery"],
  Cr: ["industrial"],
  Mg: ["industrial"],
  Ti: ["industrial"],
  V: ["industrial"],
  Si: ["industrial"],
  Nb: ["industrial"],
  // 배터리 금속
  Li: ["battery"],
  Co: ["battery"],
  // 희토류
  ...Object.fromEntries(REE.map((s) => [s, ["rare-earth"] as const])),
  // 기술 금속
  Ga: ["tech"],
  Ge: ["tech"],
  In: ["tech"],
  Te: ["tech"],
  Sb: ["tech"],
  Ta: ["tech"],
  Hf: ["tech"],
  Re: ["tech"],
  Be: ["tech"],
  Zr: ["tech"],
  Bi: ["tech"],
  Se: ["tech"],
  // 비료 원료
  K: ["fertilizer"],
  P: ["fertilizer"],
  N: ["fertilizer"],
  // 핵연료
  U: ["nuclear"],
  Th: ["nuclear"],
  // 화학 분류
  Na: ["alkali"],
  Rb: ["alkali"],
  Cs: ["alkali"],
  Ca: ["alkaline-earth"],
  Sr: ["alkaline-earth"],
  Ba: ["alkaline-earth"],
  Cd: ["other-metal"],
  Hg: ["other-metal"],
  Tl: ["other-metal"],
  B: ["metalloid"],
  As: ["metalloid"],
  H: ["nonmetal"],
  C: ["nonmetal"],
  O: ["nonmetal"],
  S: ["nonmetal"],
  F: ["halogen"],
  Cl: ["halogen"],
  Br: ["halogen"],
  I: ["halogen"],
  He: ["noble-gas"],
  Ne: ["noble-gas"],
  Ar: ["noble-gas"],
  Kr: ["noble-gas"],
  Xe: ["noble-gas"],
  Rn: ["noble-gas"],
  Tc: ["radioactive"],
  Po: ["radioactive"],
  At: ["radioactive"],
  Fr: ["radioactive"],
  Ra: ["radioactive"],
  Ac: ["radioactive"],
  Pa: ["radioactive"],
  ...Object.fromEntries(SUPERHEAVY.map((s) => [s, ["radioactive"] as const])),
}

/** 등급과 가격 지표. 여기 없는 원소는 C등급이고 가격 필드를 모두 비운다. */
export type PricingSeed = {
  grade: Grade
  /**
   * 자동 수집 출처와 출처 안의 시리즈 이름(Pink Sheet는 `Monthly Prices` 시트의 열 이름, FRED는 시리즈 ID,
   * IMF는 `External` 시트 1행의 코드이고 코드가 없는 열은 2행의 설명, 관세청은 10자리 HS 코드).
   */
  priceSource?: PriceSource
  priceSeries?: string
  /** 출처 값을 이 수로 나눠 거래 단위 가격으로 저장한다(출처 단위와 거래 단위가 다를 때만). */
  priceDivisor?: number
  benchmarkLabel?: string
  proxyLabel?: string
  tradeUnit?: string
  kgPerUnit?: number
}

const pinkSheet = (priceSeries: string) =>
  ({ priceSource: "pink_sheet", priceSeries }) as const
const imf = (priceSeries: string) =>
  ({ priceSource: "imf", priceSeries }) as const
const TROY_OZ_KG = 0.0311034768
const customsKr = (priceSeries: string, name: string) =>
  ({
    grade: "A",
    benchmarkLabel: `한국 ${name} 수입 단가(CIF)`,
    tradeUnit: "kg",
    kgPerUnit: 1,
    priceSource: "customs_kr",
    priceSeries,
  }) as const
const NDFEB_MAGNET = {
  grade: "A",
  benchmarkLabel: "한국 영구자석 수입 단가(CIF)",
  proxyLabel: "금속 영구자석(네오디뮴 자석)",
  tradeUnit: "kg",
  priceSource: "customs_kr",
  priceSeries: "8505119000",
} as const
const LME = { benchmarkLabel: "LME 현물", tradeUnit: "mt", kgPerUnit: 1000 }
const LONDON = {
  benchmarkLabel: "런던 고시 가격",
  tradeUnit: "troy oz",
  kgPerUnit: TROY_OZ_KG,
}

export const ELEMENT_PRICING: Record<string, PricingSeed> = {
  // A등급: World Bank Pink Sheet
  Al: { grade: "A", ...LME, ...pinkSheet("Aluminum") },
  Cu: { grade: "A", ...LME, ...pinkSheet("Copper") },
  Pb: { grade: "A", ...LME, ...pinkSheet("Lead") },
  Sn: { grade: "A", ...LME, ...pinkSheet("Tin") },
  Ni: { grade: "A", ...LME, ...pinkSheet("Nickel") },
  Zn: { grade: "A", ...LME, ...pinkSheet("Zinc") },
  Au: { grade: "A", ...LONDON, ...pinkSheet("Gold") },
  Ag: { grade: "A", ...LONDON, ...pinkSheet("Silver") },
  Pt: { grade: "A", ...LONDON, ...pinkSheet("Platinum") },
  // A등급, 대리 가격(kg당 가격 없음)
  Fe: {
    grade: "A",
    benchmarkLabel: "철광석 중국 도착가",
    ...pinkSheet("Iron ore, cfr spot"),
    proxyLabel: "철광석(Fe 62%)",
    tradeUnit: "dmtu",
  },
  K: {
    grade: "A",
    benchmarkLabel: "염화칼륨 현물",
    ...pinkSheet("Potassium chloride **"),
    proxyLabel: "염화칼륨(비료)",
    tradeUnit: "mt",
  },
  P: {
    grade: "A",
    benchmarkLabel: "인광석 현물",
    ...pinkSheet("Phosphate rock"),
    proxyLabel: "인광석",
    tradeUnit: "mt",
  },
  // A등급, FRED, 대리 가격
  U: {
    grade: "A",
    benchmarkLabel: "우라늄 정광 현물",
    proxyLabel: "우라늄 정광(U3O8)",
    // FRED 단위가 U.S. Dollars per Pound다. 대리 가격이라 kg 환산 계수는 없다.
    tradeUnit: "lb",
    priceSource: "fred",
    priceSeries: "PURANUSDM",
  },
  // A등급: IMF 국제 원자재 가격(Primary Commodity Prices) 월별 시세(#52)
  Co: { grade: "A", ...LME, ...imf("PCOBA") },
  Pd: {
    grade: "A",
    benchmarkLabel: "LME 현물",
    tradeUnit: "troy oz",
    kgPerUnit: TROY_OZ_KG,
    ...imf("PPALLA"),
  },
  // IMF 단위는 USD/t다. 거래 단위를 kg으로 두고 톤 값을 1,000으로 나눠 저장한다.
  Mo: {
    grade: "A",
    benchmarkLabel: "LME 배소 정광",
    proxyLabel: "배소 몰리브덴 정광(Mo 57–63%)",
    tradeUnit: "kg",
    ...imf("PLMMODY"),
    priceDivisor: 1000,
  },
  // IMF 코드가 없는 열이라 설명으로 찾는다. 실제 파일의 설명은 "≥99%"가 "=99%"로 들어 있다.
  // 세 금속 모두 USD/t다. 리튬은 탄산리튬, 망간은 광석 대신 금속 가격으로 바꿨다(#51).
  Li: {
    grade: "A",
    benchmarkLabel: "리튬 금속(배터리급)",
    tradeUnit: "mt",
    kgPerUnit: 1000,
    ...imf("Lithium Metal =99%, Battery Grade"),
  },
  Mn: {
    grade: "A",
    benchmarkLabel: "전해 망간 금속 북서유럽 도착가",
    tradeUnit: "mt",
    kgPerUnit: 1000,
    ...imf("Manganese Electro CIF NWE (US$/MT)"),
  },
  Si: {
    grade: "A",
    benchmarkLabel: "규소 금속 북서유럽 도착가",
    tradeUnit: "mt",
    kgPerUnit: 1000,
    ...imf("Silicon Lumps CIF NWE (US$/MT)"),
  },
  // A등급: 한국 관세청 수입 실적(공공데이터포털)으로 낸 월 수입 단가(#57·#58·#59). 시리즈는 HS 코드이고 출처
  // 단위는 USD/kg다. 수입량 기준선은 `lib/prices/customs-kr.ts`의 MIN_MONTHLY_IMPORT_KG에 둔다.
  Ga: customsKr("8112923000", "갈륨"),
  Mg: customsKr("8104110000", "마그네슘"),
  // #59: 가격이 없던 C등급에서 올린 자원
  In: customsKr("8112925000", "인듐"),
  Sb: customsKr("8110100000", "안티몬"),
  Nb: customsKr("8112926000", "니오븀"),
  Ge: customsKr("8112921000", "게르마늄"),
  // 거래 단위를 troy oz로 두고 kg 값을 1 troy oz의 kg 수 역수로 나눠 저장한다.
  Rh: {
    grade: "A",
    benchmarkLabel: "한국 로듐 수입 단가(CIF)",
    tradeUnit: "troy oz",
    kgPerUnit: TROY_OZ_KG,
    priceSource: "customs_kr",
    priceSeries: "7110310000",
    priceDivisor: 1 / TROY_OZ_KG,
  },
  // A등급, 관세청, 대리 가격. 텅스텐은 APT가 든 텅스텐산염, 네오디뮴·프라세오디뮴은 같은 금속 영구자석 단가를 쓴다.
  W: {
    grade: "A",
    benchmarkLabel: "한국 텅스텐산염 수입 단가(CIF)",
    proxyLabel: "텅스텐산염(APT)",
    tradeUnit: "kg",
    priceSource: "customs_kr",
    priceSeries: "2841800000",
  },
  Nd: NDFEB_MAGNET,
  Pr: NDFEB_MAGNET,
  // B등급: 거래되지만 무료 자동 수집이 어려움(분기 1회 수동 입력). 가격 지표와 단위는 초기 가격의
  // 출처인 USGS Mineral Commodity Summaries의 가격 행을 따른다(`b-grade-prices.ts`).
  // B등급, 대리 가격(kg당 가격 없음)
  Tb: {
    grade: "B",
    benchmarkLabel: "산화테르븀 99.99% FOB",
    proxyLabel: "산화테르븀",
    tradeUnit: "kg",
  },
  Dy: {
    grade: "B",
    benchmarkLabel: "산화디스프로슘 99.5% FOB",
    proxyLabel: "산화디스프로슘",
    tradeUnit: "kg",
  },
}
