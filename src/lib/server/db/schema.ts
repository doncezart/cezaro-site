import { pgTable, text, integer, timestamp, boolean } from 'drizzle-orm/pg-core';

export const user = pgTable('user', {
	id: text('id').primaryKey(),
	age: integer('age'),
	username: text('username').notNull().unique(),
	passwordHash: text('password_hash').notNull()
});

export const session = pgTable('session', {
	id: text('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id),
	expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull()
});

export const posts = pgTable('posts', {
	slug: text('id').primaryKey(),
	title: text('title').notNull(),
	description: text('description'),
	thumbnail: text('thumbnail'),
	lang: text('lang').notNull(),
	category: text('category').notNull(),
	subcategory: text('subcategory').notNull(),
	content: text('content').notNull(),
	date: timestamp('date', { withTimezone: true }).notNull().defaultNow(),
	highlighted: boolean('highlighted').notNull().default(false)
});

export type Session = typeof session.$inferSelect;
export type User = typeof user.$inferSelect;
