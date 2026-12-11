/**
 * 스키마의 정본(#3). 용어는 GLOSSARY.md를 따른다. 변경 경로는
 * **이 파일 → `npm run db:generate` → `npm run db:migrate`** 하나뿐이다.
 *
 * 값 집합은 pgEnum이 아니라 text + CHECK로 둔다(investmentdiary와 같은 방식). 값을 더할 때
 * enum 변경 마이그레이션의 제약을 피하고, 추론 타입은 `$type`으로 좁힌다.
 *
 * numeric 열은 `mode: "number"`다. 가격·비중은 double 정밀도 안이다.
 */
import { sql, type SQL } from "drizzle-orm"
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core"

// ── 값 집합 ────────────────────────────────────────────────────────────────

export const RESOURCE_KINDS = ["element", "non_element"] as const
export type ResourceKind = (typeof RESOURCE_KINDS)[number]

/** 데이터 등급. A: 자동 수집, B: 손 입력, C: 거래 시장이 사실상 없음. */
export const GRADES = ["A", "B", "C"] as const
export type Grade = (typeof GRADES)[number]

/** 공부 콘텐츠와 노출의 상태. AI가 처음 쓴 것은 초안이고, 관리자가 확인하면 검수 완료다. */
export const REVIEW_STATUSES = ["draft", "reviewed"] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

/** 자동 수집 출처. 손 입력 자원(B등급)은 출처 열을 비운다. */
export const PRICE_SOURCES = [
  "pink_sheet",
  "fred",
  "imf",
  "customs_kr",
] as const
export type PriceSource = (typeof PRICE_SOURCES)[number]

export const INPUT_METHODS = ["auto", "manual"] as const
export type InputMethod = (typeof INPUT_METHODS)[number]

/** 확정 가격은 화면에 쓰고, 보류 가격은 관리자가 확인하기 전까지 쓰지 않는다. */
export const PRICE_STATUSES = ["confirmed", "held"] as const
export type PriceStatus = (typeof PRICE_STATUSES)[number]

export const MARKETS = ["KR", "US"] as const
export type Market = (typeof MARKETS)[number]

export const PRODUCT_TYPES = ["stock", "etf", "etn"] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

/** 자원 가격이 종목에 미치는 방향. 생산자는 수혜, 소비자는 비용, 추종 상품은 그대로 따라감. */
export const RELATIONS = ["producer", "consumer", "tracker"] as const
export type Relation = (typeof RELATIONS)[number]

/** 노출도(상/중/하). */
export const INTENSITIES = ["high", "medium", "low"] as const
export type Intensity = (typeof INTENSITIES)[number]

export const FETCH_OUTCOMES = ["updated", "unchanged", "failed"] as const
export type FetchOutcome = (typeof FETCH_OUTCOMES)[number]

function oneOf(column: string, values: readonly string[]): SQL {
  const list = values.map((v) => `'${v}'`).join(", ")
  return sql.raw(`"${column}" in (${list})`)
}

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

// ── 자원 ────────────────────────────────────────────────────────────────────

/**
 * 자원. 원소 자원과 비원소 자원이 같은 테이블을 쓴다.
 *
 * - 원소 자원은 원자번호와 주기율표 칸(grid_row, grid_col)을 갖는다. 칸은 18열 표준 배치이고,
 *   란타넘족·악티늄족은 아래로 뺀 9·10행에 둔다.
 * - 가격 지표는 자원마다 하나다: 출처(price_source) + 출처 안의 시리즈 이름(price_series) +
 *   화면에 쓰는 지표 이름(benchmark_label).
 * - 대리 가격(proxy_label이 있음)을 쓰는 자원은 kg당 가격을 갖지 않는다(kg_per_unit 비움).
 * - 출처 시리즈의 단위가 거래 단위와 다르면 수집기가 출처 값을 price_divisor로 나눠 저장한다
 *   (IMF 몰리브덴은 톤당 값 → kg당 값이라 1000). 비우면 그대로 저장한다.
 */
export const resources = pgTable(
  "resources",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    kind: text("kind").$type<ResourceKind>().notNull(),
    nameKo: text("name_ko").notNull(),
    nameEn: text("name_en").notNull(),
    symbol: text("symbol"),
    atomicNumber: integer("atomic_number").unique(),
    gridRow: integer("grid_row"),
    gridCol: integer("grid_col"),
    grade: text("grade").$type<Grade>().notNull().default("C"),
    priceSource: text("price_source").$type<PriceSource>(),
    priceSeries: text("price_series"),
    priceDivisor: numeric("price_divisor", { mode: "number" }),
    benchmarkLabel: text("benchmark_label"),
    proxyLabel: text("proxy_label"),
    tradeUnit: text("trade_unit"),
    kgPerUnit: numeric("kg_per_unit", { mode: "number" }),
    summary: text("summary"),
    priceDrivers: text("price_drivers"),
    notInvestableReason: text("not_investable_reason"),
    reviewStatus: text("review_status")
      .$type<ReviewStatus>()
      .notNull()
      .default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("resources_kind_valid", oneOf("kind", RESOURCE_KINDS)),
    check("resources_grade_valid", oneOf("grade", GRADES)),
    check(
      "resources_review_status_valid",
      oneOf("review_status", REVIEW_STATUSES)
    ),
    check(
      "resources_price_source_valid",
      sql`${t.priceSource} is null or ${oneOf("price_source", PRICE_SOURCES)}`
    ),
    // 원소는 원자번호와 칸을 모두 갖고, 비원소는 셋 다 비운다.
    check(
      "resources_element_shape",
      sql`(${t.kind} = 'element' and ${t.atomicNumber} is not null and ${t.gridRow} is not null and ${t.gridCol} is not null and ${t.symbol} is not null)
       or (${t.kind} = 'non_element' and ${t.atomicNumber} is null and ${t.gridRow} is null and ${t.gridCol} is null)`
    ),
    check(
      "resources_atomic_number_range",
      sql`${t.atomicNumber} is null or ${t.atomicNumber} between 1 and 118`
    ),
    check(
      "resources_grid_range",
      sql`${t.gridRow} is null or (${t.gridRow} between 1 and 10 and ${t.gridCol} between 1 and 18)`
    ),
    // 자동 수집 출처가 있으면 출처 안의 시리즈 이름도 있어야 한다.
    check(
      "resources_series_with_source",
      sql`(${t.priceSource} is null) = (${t.priceSeries} is null)`
    ),
    check(
      "resources_no_kg_for_proxy",
      sql`${t.proxyLabel} is null or ${t.kgPerUnit} is null`
    ),
    check(
      "resources_price_divisor_with_source",
      sql`${t.priceDivisor} is null or (${t.priceSource} is not null and ${t.priceDivisor} > 0)`
    ),
    check(
      "resources_kg_per_unit_positive",
      sql`${t.kgPerUnit} is null or ${t.kgPerUnit} > 0`
    ),
    unique("resources_grid_cell").on(t.gridRow, t.gridCol),
  ]
)

/** 카테고리(귀금속, 산업금속, 배터리 금속, 희토류, 에너지, 곡물 등). */
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameKo: text("name_ko").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
})

/** 자원은 카테고리를 여러 개 가질 수 있고, 그중 많아야 하나가 주 카테고리다. */
export const resourceCategories = pgTable(
  "resource_categories",
  {
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
  },
  (t) => [
    primaryKey({
      name: "resource_categories_pkey",
      columns: [t.resourceId, t.categoryId],
    }),
    uniqueIndex("resource_categories_one_primary")
      .on(t.resourceId)
      .where(sql`${t.isPrimary}`),
    index("resource_categories_category_idx").on(t.categoryId),
  ]
)

// ── 가격 ────────────────────────────────────────────────────────────────────

/**
 * 월 가격. 그 달 가격 지표의 월평균(관세청 수입 단가는 그 달까지 3개월 합계)이고 달러와 거래 단위로 적는다. 자원과 연월 조합마다 하나뿐이다.
 * month는 그 달 1일이다. 값이 비어 있으면 보류 상태여야 한다.
 */
export const prices = pgTable(
  "prices",
  {
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    month: date("month").notNull(),
    value: numeric("value", { mode: "number" }),
    source: text("source").notNull(),
    inputMethod: text("input_method").$type<InputMethod>().notNull(),
    status: text("status").$type<PriceStatus>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ name: "prices_pkey", columns: [t.resourceId, t.month] }),
    check("prices_month_first_day", sql`extract(day from ${t.month}) = 1`),
    check("prices_input_method_valid", oneOf("input_method", INPUT_METHODS)),
    check("prices_status_valid", oneOf("status", PRICE_STATUSES)),
    check("prices_value_positive", sql`${t.value} is null or ${t.value} > 0`),
    check(
      "prices_empty_is_held",
      sql`${t.value} is not null or ${t.status} = 'held'`
    ),
  ]
)

// ── 공부 ────────────────────────────────────────────────────────────────────

/** 주요 생산국과 비중(%). 연 1회 갱신하며 기준 연도가 붙는다. */
export const productions = pgTable(
  "productions",
  {
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    countryCode: text("country_code").notNull(),
    share: numeric("share", { mode: "number" }).notNull(),
    year: integer("year").notNull(),
  },
  (t) => [
    primaryKey({
      name: "productions_pkey",
      columns: [t.resourceId, t.countryCode, t.year],
    }),
    check(
      "productions_country_code_iso2",
      sql`${t.countryCode} ~ '^[A-Z]{2}$'`
    ),
    check(
      "productions_share_percent",
      sql`${t.share} > 0 and ${t.share} <= 100`
    ),
  ]
)

/** 자원을 수요하는 산업 분야. */
export const industries = pgTable("industries", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameKo: text("name_ko").notNull(),
  description: text("description"),
})

/** 용도 비중: 한 자원의 전체 수요 중 한 산업이 차지하는 비율(%). */
export const usages = pgTable(
  "usages",
  {
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    industryId: integer("industry_id")
      .notNull()
      .references(() => industries.id, { onDelete: "cascade" }),
    share: numeric("share", { mode: "number" }).notNull(),
    year: integer("year").notNull(),
  },
  (t) => [
    primaryKey({
      name: "usages_pkey",
      columns: [t.resourceId, t.industryId, t.year],
    }),
    index("usages_industry_idx").on(t.industryId),
    check("usages_share_percent", sql`${t.share} > 0 and ${t.share} <= 100`),
  ]
)

// ── 종목과 노출 ──────────────────────────────────────────────────────────────

/**
 * 종목. 시세는 저장하지 않는다. 외부 시세 링크는 시장과 티커로 만든다
 * (KR은 네이버증권, US는 Yahoo Finance).
 */
export const stocks = pgTable(
  "stocks",
  {
    id: serial("id").primaryKey(),
    market: text("market").$type<Market>().notNull(),
    ticker: text("ticker").notNull(),
    name: text("name").notNull(),
    productType: text("product_type").$type<ProductType>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("stocks_market_ticker").on(t.market, t.ticker),
    check("stocks_market_valid", oneOf("market", MARKETS)),
    check("stocks_product_type_valid", oneOf("product_type", PRODUCT_TYPES)),
  ]
)

/**
 * 노출: 자원과 종목 사이의 연결 하나. (자원, 종목, 관계 유형) 조합마다 하나라서, 한 종목이 같은
 * 자원의 생산자이면서 소비자일 수 있다. 근거 메모는 반드시 있다.
 */
export const exposures = pgTable(
  "exposures",
  {
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    stockId: integer("stock_id")
      .notNull()
      .references(() => stocks.id, { onDelete: "cascade" }),
    relation: text("relation").$type<Relation>().notNull(),
    intensity: text("intensity").$type<Intensity>().notNull(),
    rationale: text("rationale").notNull(),
    reviewStatus: text("review_status")
      .$type<ReviewStatus>()
      .notNull()
      .default("draft"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({
      name: "exposures_pkey",
      columns: [t.resourceId, t.stockId, t.relation],
    }),
    index("exposures_stock_idx").on(t.stockId),
    check("exposures_relation_valid", oneOf("relation", RELATIONS)),
    check("exposures_intensity_valid", oneOf("intensity", INTENSITIES)),
    check(
      "exposures_review_status_valid",
      oneOf("review_status", REVIEW_STATUSES)
    ),
    check("exposures_rationale_present", sql`btrim(${t.rationale}) <> ''`),
  ]
)

// ── 개인 기록(관리자에게만 보임) ─────────────────────────────────────────────

/** 자원 메모: 관리자가 한 자원에 날짜를 붙여 남기는 개인 기록. */
export const resourceNotes = pgTable(
  "resource_notes",
  {
    id: serial("id").primaryKey(),
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    writtenOn: date("written_on")
      .notNull()
      .default(sql`current_date`),
    body: text("body").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("resource_notes_resource_idx").on(t.resourceId, t.writtenOn)]
)

/** 관심 자원. 관리자 한 명뿐이라 사용자 열이 없다. */
export const watchlist = pgTable("watchlist", {
  resourceId: integer("resource_id")
    .primaryKey()
    .references(() => resources.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
})

// ── 수집 로그 ────────────────────────────────────────────────────────────────

/**
 * 수집기 실행 한 번의 기록. 출처 파일의 갱신일이 그대로면 `unchanged`로 남는다.
 * revised는 출처가 과거 값을 고쳐 덮어쓴 건수, held는 보류로 저장한 건수다.
 */
export const fetchLogs = pgTable(
  "fetch_logs",
  {
    id: serial("id").primaryKey(),
    ranAt: timestamp("ran_at", { withTimezone: true }).notNull().defaultNow(),
    source: text("source").$type<PriceSource>().notNull(),
    outcome: text("outcome").$type<FetchOutcome>().notNull(),
    sourceUpdatedOn: date("source_updated_on"),
    inserted: integer("inserted").notNull().default(0),
    revised: integer("revised").notNull().default(0),
    held: integer("held").notNull().default(0),
    message: text("message"),
  },
  (t) => [
    index("fetch_logs_source_ran_at_idx").on(t.source, t.ranAt),
    check("fetch_logs_source_valid", oneOf("source", PRICE_SOURCES)),
    check("fetch_logs_outcome_valid", oneOf("outcome", FETCH_OUTCOMES)),
  ]
)

// Better Auth 테이블은 어댑터가 기본 이름(단수 테이블명, 문자열 id)으로 찾는다. `updated_at`은
// Better Auth가 직접 채우므로 `updatedAt()`(`$onUpdate`)를 쓰지 않는다.
const authUpdatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: authUpdatedAt(),
})

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: authUpdatedAt(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)]
)

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: authUpdatedAt(),
  },
  (t) => [
    index("account_user_id_idx").on(t.userId),
    uniqueIndex("account_provider_account_idx").on(t.providerId, t.accountId),
  ]
)

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: authUpdatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)]
)
