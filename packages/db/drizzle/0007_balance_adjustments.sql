ALTER TABLE "entries" DROP CONSTRAINT "entries_fit_their_kind";--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "direction" text;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_fit_their_kind" CHECK (case "entries"."kind"
        when 'transfer' then "entries"."to_wallet_id" is not null and "entries"."to_wallet_id" <> "entries"."wallet_id" and "entries"."category_id" is null and "entries"."direction" is null
        when 'balance_adjustment' then "entries"."direction" is not null and "entries"."direction" in ('missing', 'extra') and "entries"."to_wallet_id" is null and "entries"."category_id" is null
        else "entries"."to_wallet_id" is null and "entries"."category_id" is not null and "entries"."direction" is null end);