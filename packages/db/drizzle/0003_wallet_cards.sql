ALTER TABLE "wallets" ADD COLUMN "card_style" jsonb DEFAULT '{"type":"preset","preset":"slate"}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "card_name" text;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "card_last_four" text;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "card_image" text;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "sort_order" integer;--> statement-breakpoint
UPDATE "wallets" SET "sort_order" = "added"."place"
	FROM (SELECT "id", row_number() OVER (ORDER BY "created_at") AS "place" FROM "wallets") AS "added"
	WHERE "wallets"."id" = "added"."id";--> statement-breakpoint
ALTER TABLE "wallets" ALTER COLUMN "sort_order" SET NOT NULL;