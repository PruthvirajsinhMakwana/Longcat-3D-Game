import { boolean, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const players = pgTable('players', {
  uid: text('uid').primaryKey(),
  email: text('email'),
  displayName: text('display_name').notNull(),
  country: text('country').notNull().default('India'),
  state: text('state').notNull().default('Gujarat'),
  skin: text('skin').notNull().default('golden'),
  catFace: text('cat_face').notNull().default('classic'),
  highestLevel: integer('highest_level').notNull().default(1),
  totalSolved: integer('total_solved').notNull().default(0),
  totalStars: integer('total_stars').notNull().default(0),
  dailyStreak: integer('daily_streak').notNull().default(0),
  score: integer('score').notNull().default(0),
  clearedLv50: boolean('cleared_lv50').notNull().default(false),
  clearedLv100: boolean('cleared_lv100').notNull().default(false),
  savePayload: text('save_payload'),
  isSeeded: boolean('is_seeded').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type PlayerRow = typeof players.$inferSelect;
export type NewPlayerRow = typeof players.$inferInsert;
