import {
  pgTable, text, integer, serial, boolean, timestamp
} from 'drizzle-orm/pg-core';

// ── Auth ──────────────────────────────────────────────────────────────────────

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull()
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull()
});

// ── Notes ─────────────────────────────────────────────────────────────────────

export const post = pgTable('post', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  thumbnail: text('thumbnail'),
  lang: text('lang').notNull(),
  category: text('category').notNull(),
  subcategory: text('subcategory'),
  content: text('content').notNull(),
  date: timestamp('date', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  highlighted: boolean('highlighted').notNull().default(false)
});

// ── Photos ────────────────────────────────────────────────────────────────────

export const photoAlbum = pgTable('photo_album', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  coverUrl: text('cover_url'),
  blurDataUrl: text('blur_data_url'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const photoItem = pgTable('photo_item', {
  id: serial('id').primaryKey(),
  albumId: integer('album_id').notNull().references(() => photoAlbum.id, { onDelete: 'cascade' }),
  title: text('title'),
  description: text('description'),
  mediaUrl: text('media_url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  blurDataUrl: text('blur_data_url'),
  mediaType: text('media_type').notNull().default('image'),
  previewUrl: text('preview_url'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const photoTag = pgTable('photo_tag', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique()
});

export const photoItemTag = pgTable('photo_item_tag', {
  itemId: integer('item_id').notNull().references(() => photoItem.id, { onDelete: 'cascade' }),
  tagId: integer('tag_id').notNull().references(() => photoTag.id, { onDelete: 'cascade' })
});

// ── Music ─────────────────────────────────────────────────────────────────────

export const song = pgTable('song', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  album: text('album'),
  year: integer('year'),
  moods: text('moods').array().notNull().default([]),
  genres: text('genres').array().notNull().default([]),
  previewUrl: text('preview_url').notNull(),
  externalUrl: text('external_url'),
  thumbnailUrl: text('thumbnail_url'),
  blurDataUrl: text('blur_data_url'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

// ── Type exports ──────────────────────────────────────────────────────────────

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type Post = typeof post.$inferSelect;
export type PhotoAlbum = typeof photoAlbum.$inferSelect;
export type PhotoItem = typeof photoItem.$inferSelect;
export type Song = typeof song.$inferSelect;
