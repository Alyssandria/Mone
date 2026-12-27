ALTER TABLE "entries" ALTER COLUMN "category_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "to_wallet_id" uuid;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "transfer_id" uuid;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_to_wallet_id_wallets_id_fk" FOREIGN KEY ("to_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_transfer_id_entries_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."entries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_fit_their_kind" CHECK (case when "entries"."kind" = 'transfer'
        then "entries"."to_wallet_id" is not null and "entries"."to_wallet_id" <> "entries"."wallet_id" and "entries"."category_id" is null
        else "entries"."to_wallet_id" is null and "entries"."category_id" is not null end);--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_fee_is_expense" CHECK ("entries"."transfer_id" is null or "entries"."kind" = 'expense');