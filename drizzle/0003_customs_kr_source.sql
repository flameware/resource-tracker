ALTER TABLE "fetch_logs" DROP CONSTRAINT "fetch_logs_source_valid";--> statement-breakpoint
ALTER TABLE "resources" DROP CONSTRAINT "resources_price_source_valid";--> statement-breakpoint
ALTER TABLE "fetch_logs" ADD CONSTRAINT "fetch_logs_source_valid" CHECK ("source" in ('pink_sheet', 'fred', 'imf', 'customs_kr'));--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_price_source_valid" CHECK ("resources"."price_source" is null or "price_source" in ('pink_sheet', 'fred', 'imf', 'customs_kr'));