CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"first_cutoff_day" integer NOT NULL,
	"second_cutoff_day" integer NOT NULL,
	"payday_offset_days" integer NOT NULL,
	"sunday_rule" text NOT NULL,
	CONSTRAINT "settings_has_one_row" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;