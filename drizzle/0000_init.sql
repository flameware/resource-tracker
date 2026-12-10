CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_ko" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "exposures" (
	"resource_id" integer NOT NULL,
	"stock_id" integer NOT NULL,
	"relation" text NOT NULL,
	"intensity" text NOT NULL,
	"rationale" text NOT NULL,
	"review_status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exposures_pkey" PRIMARY KEY("resource_id","stock_id","relation"),
	CONSTRAINT "exposures_relation_valid" CHECK ("relation" in ('producer', 'consumer', 'tracker')),
	CONSTRAINT "exposures_intensity_valid" CHECK ("intensity" in ('high', 'medium', 'low')),
	CONSTRAINT "exposures_review_status_valid" CHECK ("review_status" in ('draft', 'reviewed')),
	CONSTRAINT "exposures_rationale_present" CHECK (btrim("exposures"."rationale") <> '')
);
--> statement-breakpoint
CREATE TABLE "fetch_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"ran_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text NOT NULL,
	"outcome" text NOT NULL,
	"source_updated_on" date,
	"inserted" integer DEFAULT 0 NOT NULL,
	"revised" integer DEFAULT 0 NOT NULL,
	"held" integer DEFAULT 0 NOT NULL,
	"message" text,
	CONSTRAINT "fetch_logs_source_valid" CHECK ("source" in ('pink_sheet', 'fred')),
	CONSTRAINT "fetch_logs_outcome_valid" CHECK ("outcome" in ('updated', 'unchanged', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "industries" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_ko" text NOT NULL,
	"description" text,
	CONSTRAINT "industries_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"resource_id" integer NOT NULL,
	"month" date NOT NULL,
	"value" numeric,
	"source" text NOT NULL,
	"input_method" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prices_pkey" PRIMARY KEY("resource_id","month"),
	CONSTRAINT "prices_month_first_day" CHECK (extract(day from "prices"."month") = 1),
	CONSTRAINT "prices_input_method_valid" CHECK ("input_method" in ('auto', 'manual')),
	CONSTRAINT "prices_status_valid" CHECK ("status" in ('confirmed', 'held')),
	CONSTRAINT "prices_value_positive" CHECK ("prices"."value" is null or "prices"."value" > 0),
	CONSTRAINT "prices_empty_is_held" CHECK ("prices"."value" is not null or "prices"."status" = 'held')
);
--> statement-breakpoint
CREATE TABLE "productions" (
	"resource_id" integer NOT NULL,
	"country_code" text NOT NULL,
	"share" numeric NOT NULL,
	"year" integer NOT NULL,
	CONSTRAINT "productions_pkey" PRIMARY KEY("resource_id","country_code","year"),
	CONSTRAINT "productions_country_code_iso2" CHECK ("productions"."country_code" ~ '^[A-Z]{2}$'),
	CONSTRAINT "productions_share_percent" CHECK ("productions"."share" > 0 and "productions"."share" <= 100)
);
--> statement-breakpoint
CREATE TABLE "resource_categories" (
	"resource_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "resource_categories_pkey" PRIMARY KEY("resource_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "resource_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"resource_id" integer NOT NULL,
	"written_on" date DEFAULT current_date NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"kind" text NOT NULL,
	"name_ko" text NOT NULL,
	"name_en" text NOT NULL,
	"symbol" text,
	"atomic_number" integer,
	"grid_row" integer,
	"grid_col" integer,
	"grade" text DEFAULT 'C' NOT NULL,
	"price_source" text,
	"price_series" text,
	"benchmark_label" text,
	"proxy_label" text,
	"trade_unit" text,
	"kg_per_unit" numeric,
	"summary" text,
	"price_drivers" text,
	"not_investable_reason" text,
	"review_status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resources_slug_unique" UNIQUE("slug"),
	CONSTRAINT "resources_atomic_number_unique" UNIQUE("atomic_number"),
	CONSTRAINT "resources_grid_cell" UNIQUE("grid_row","grid_col"),
	CONSTRAINT "resources_kind_valid" CHECK ("kind" in ('element', 'non_element')),
	CONSTRAINT "resources_grade_valid" CHECK ("grade" in ('A', 'B', 'C')),
	CONSTRAINT "resources_review_status_valid" CHECK ("review_status" in ('draft', 'reviewed')),
	CONSTRAINT "resources_price_source_valid" CHECK ("resources"."price_source" is null or "price_source" in ('pink_sheet', 'fred')),
	CONSTRAINT "resources_element_shape" CHECK (("resources"."kind" = 'element' and "resources"."atomic_number" is not null and "resources"."grid_row" is not null and "resources"."grid_col" is not null and "resources"."symbol" is not null)
       or ("resources"."kind" = 'non_element' and "resources"."atomic_number" is null and "resources"."grid_row" is null and "resources"."grid_col" is null)),
	CONSTRAINT "resources_atomic_number_range" CHECK ("resources"."atomic_number" is null or "resources"."atomic_number" between 1 and 118),
	CONSTRAINT "resources_grid_range" CHECK ("resources"."grid_row" is null or ("resources"."grid_row" between 1 and 10 and "resources"."grid_col" between 1 and 18)),
	CONSTRAINT "resources_series_with_source" CHECK (("resources"."price_source" is null) = ("resources"."price_series" is null)),
	CONSTRAINT "resources_no_kg_for_proxy" CHECK ("resources"."proxy_label" is null or "resources"."kg_per_unit" is null),
	CONSTRAINT "resources_kg_per_unit_positive" CHECK ("resources"."kg_per_unit" is null or "resources"."kg_per_unit" > 0)
);
--> statement-breakpoint
CREATE TABLE "stocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"market" text NOT NULL,
	"ticker" text NOT NULL,
	"name" text NOT NULL,
	"product_type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stocks_market_ticker" UNIQUE("market","ticker"),
	CONSTRAINT "stocks_market_valid" CHECK ("market" in ('KR', 'US')),
	CONSTRAINT "stocks_product_type_valid" CHECK ("product_type" in ('stock', 'etf', 'etn'))
);
--> statement-breakpoint
CREATE TABLE "usages" (
	"resource_id" integer NOT NULL,
	"industry_id" integer NOT NULL,
	"share" numeric NOT NULL,
	"year" integer NOT NULL,
	CONSTRAINT "usages_pkey" PRIMARY KEY("resource_id","industry_id","year"),
	CONSTRAINT "usages_share_percent" CHECK ("usages"."share" > 0 and "usages"."share" <= 100)
);
--> statement-breakpoint
CREATE TABLE "watchlist" (
	"resource_id" integer PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exposures" ADD CONSTRAINT "exposures_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposures" ADD CONSTRAINT "exposures_stock_id_stocks_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stocks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productions" ADD CONSTRAINT "productions_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resource_categories" ADD CONSTRAINT "resource_categories_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resource_categories" ADD CONSTRAINT "resource_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resource_notes" ADD CONSTRAINT "resource_notes_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usages" ADD CONSTRAINT "usages_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usages" ADD CONSTRAINT "usages_industry_id_industries_id_fk" FOREIGN KEY ("industry_id") REFERENCES "public"."industries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlist" ADD CONSTRAINT "watchlist_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exposures_stock_idx" ON "exposures" USING btree ("stock_id");--> statement-breakpoint
CREATE INDEX "fetch_logs_source_ran_at_idx" ON "fetch_logs" USING btree ("source","ran_at");--> statement-breakpoint
CREATE UNIQUE INDEX "resource_categories_one_primary" ON "resource_categories" USING btree ("resource_id") WHERE "resource_categories"."is_primary";--> statement-breakpoint
CREATE INDEX "resource_categories_category_idx" ON "resource_categories" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "resource_notes_resource_idx" ON "resource_notes" USING btree ("resource_id","written_on");--> statement-breakpoint
CREATE INDEX "usages_industry_idx" ON "usages" USING btree ("industry_id");