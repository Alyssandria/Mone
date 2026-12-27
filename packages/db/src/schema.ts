import { DEFAULT_CARD_STYLE, type AdjustmentDirection, type CalendarDate, type CardStyle, type CategoryColor, type CategoryKind, type EntryKind, type Money, type SundayRule } from "@mone/core";
import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, integer, jsonb, pgTable, text, timestamp, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";

const instant = (name: string) => timestamp(name, { withTimezone: true });

/** The single owner of this Mone. Created by the setup command, never by a sign-up. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: instant("created_at").notNull(),
}).enableRLS();

/** One signed-in device. Holds only the token's hash, so a leaked table can't be used to sign in. */
export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: instant("expires_at").notNull(),
  lastUsedAt: instant("last_used_at").notNull(),
}).enableRLS();

/** Login attempts since the last success, counted per email and per IP address in 15-minute windows. */
export const loginAttempts = pgTable("login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStartedAt: instant("window_started_at").notNull(),
}).enableRLS();

/** A place where money sits. Its balance isn't here: it's calculated from the Opening Balance and entries (ADR 0004). */
export const wallets = pgTable("wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  savings: boolean("savings").notNull(),
  openingBalance: bigint("opening_balance", { mode: "number" }).$type<Money>().notNull(),
  openedOn: date("opened_on", { mode: "string" }).$type<CalendarDate>().notNull(),
  cardStyle: jsonb("card_style").$type<CardStyle>().notNull().default(DEFAULT_CARD_STYLE),
  cardName: text("card_name"),
  cardLastFour: text("card_last_four"),
  /** A small image as a data URL, so it needs no file storage. */
  cardImage: text("card_image"),
  sortOrder: integer("sort_order").notNull(),
  createdAt: instant("created_at").notNull(),
  archivedAt: instant("archived_at"),
}).enableRLS();

/** A label that groups Expenses or Income. The migration that adds this table also adds the presets. */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<CategoryKind>().notNull(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull(),
  color: text("color").$type<CategoryColor>().notNull(),
  sortOrder: integer("sort_order").notNull(),
  createdAt: instant("created_at").notNull(),
  archivedAt: instant("archived_at"),
}).enableRLS();

/** What changes a Wallet's balance. The amount is always positive; the kind, or an adjustment's direction, says which way it went. */
export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").$type<EntryKind>().notNull(),
    /** For a Transfer, the Wallet the money left. */
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id),
    /** Only for a Transfer: the Wallet the money arrived in. */
    toWalletId: uuid("to_wallet_id").references(() => wallets.id),
    /** Only for an Expense or Income. */
    categoryId: uuid("category_id").references(() => categories.id),
    /** Only for a Balance Adjustment. */
    direction: text("direction").$type<AdjustmentDirection>(),
    /** Only for an Expense that is a Transfer's fee: that Transfer. */
    transferId: uuid("transfer_id").references((): AnyPgColumn => entries.id),
    amount: bigint("amount", { mode: "number" }).$type<Money>().notNull(),
    date: date("date", { mode: "string" }).$type<CalendarDate>().notNull(),
    note: text("note"),
    /** When it was logged, which can be days after its date. Only for ordering. */
    createdAt: instant("created_at").notNull(),
  },
  ({ kind, walletId, toWalletId, categoryId, direction, transferId }) => [
    check(
      "entries_fit_their_kind",
      sql`case ${kind}
        when 'transfer' then ${toWalletId} is not null and ${toWalletId} <> ${walletId} and ${categoryId} is null and ${direction} is null
        when 'balance_adjustment' then ${direction} is not null and ${direction} in ('missing', 'extra') and ${toWalletId} is null and ${categoryId} is null
        else ${toWalletId} is null and ${categoryId} is not null and ${direction} is null end`,
    ),
    check("entries_fee_is_expense", sql`${transferId} is null or ${kind} = 'expense'`),
  ],
).enableRLS();

/** What the owner has set up. One row at most: without it, the defaults in `@mone/core` apply. */
export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    firstCutoffDay: integer("first_cutoff_day").notNull(),
    secondCutoffDay: integer("second_cutoff_day").notNull(),
    paydayOffsetDays: integer("payday_offset_days").notNull(),
    sundayRule: text("sunday_rule").$type<SundayRule>().notNull(),
  },
  ({ id }) => [check("settings_has_one_row", sql`${id} = 1`)],
).enableRLS();
