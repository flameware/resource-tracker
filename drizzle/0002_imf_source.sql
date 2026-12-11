ALTER TABLE "fetch_logs" DROP CONSTRAINT "fetch_logs_source_valid";--> statement-breakpoint
ALTER TABLE "resources" DROP CONSTRAINT "resources_price_source_valid";--> statement-breakpoint
ALTER TABLE "resources" ADD COLUMN "price_divisor" numeric;--> statement-breakpoint
ALTER TABLE "fetch_logs" ADD CONSTRAINT "fetch_logs_source_valid" CHECK ("source" in ('pink_sheet', 'fred', 'imf'));--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_price_divisor_with_source" CHECK ("resources"."price_divisor" is null or ("resources"."price_source" is not null and "resources"."price_divisor" > 0));--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_price_source_valid" CHECK ("resources"."price_source" is null or "price_source" in ('pink_sheet', 'fred', 'imf'));