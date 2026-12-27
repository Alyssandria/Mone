CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
INSERT INTO "categories" ("kind", "name", "emoji", "color", "sort_order", "created_at") VALUES
	('expense', 'Food', '🍔', 'orange', 1, now()),
	('expense', 'Transport', '🚌', 'blue', 2, now()),
	('expense', 'Shopping', '🛍️', 'pink', 3, now()),
	('expense', 'Health', '💊', 'red', 4, now()),
	('expense', 'Entertainment', '🎬', 'purple', 5, now()),
	('expense', 'Load & Subscriptions', '📱', 'teal', 6, now()),
	('expense', 'Personal', '🧴', 'amber', 7, now()),
	('expense', 'Other', '📦', 'gray', 8, now()),
	('income', 'Salary', '💼', 'green', 1, now()),
	('income', 'Freelance', '💻', 'blue', 2, now()),
	('income', 'Gift', '🎁', 'pink', 3, now()),
	('income', 'Other', '🪙', 'gray', 4, now());
