import {
	pgTable,
	text,
	integer,
	serial,
	boolean,
	timestamp,
	uniqueIndex,
	primaryKey
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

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

// ── Languages ─────────────────────────────────────────────────────────────────

export const siteLanguage = pgTable('site_language', {
	code: text('code').primaryKey(),
	name: text('name').notNull(),
	enabled: boolean('enabled').notNull().default(true),
	position: integer('position').notNull().default(0)
});

// ── Notes ─────────────────────────────────────────────────────────────────────

export const note = pgTable('note', {
	id: serial('id').primaryKey(),
	highlighted: boolean('highlighted').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const noteTranslation = pgTable(
	'note_translation',
	{
		id: serial('id').primaryKey(),
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull().default('Untitled Note'),
		description: text('description'),
		content: text('content').notNull().default(''),
		status: text('status').notNull().default('draft'),
		readingTimeMinutes: integer('reading_time_minutes').notNull().default(0),
		publishedAt: timestamp('published_at', { withTimezone: true, mode: 'date' }),
		updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
	},
	(t) => [uniqueIndex('note_translation_note_id_lang_idx').on(t.noteId, t.lang)]
);

// ── Categories ────────────────────────────────────────────────────────────────

export const category = pgTable('category', {
	id: serial('id').primaryKey(),
	parentId: integer('parent_id').references((): AnyPgColumn => category.id),
	position: integer('position').notNull().default(0)
});

export const categoryTranslation = pgTable(
	'category_translation',
	{
		id: serial('id').primaryKey(),
		categoryId: integer('category_id').notNull().references(() => category.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		name: text('name').notNull(),
		slug: text('slug').notNull(),
	},
	(t) => [
		uniqueIndex('category_translation_category_id_lang_idx').on(t.categoryId, t.lang),
		uniqueIndex('category_translation_lang_slug_idx').on(t.lang, t.slug),
	]
);

// ── Tags ──────────────────────────────────────────────────────────────────────

export const tag = pgTable('tag', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique()
});

export const tagTranslation = pgTable(
	'tag_translation',
	{
		id: serial('id').primaryKey(),
		tagId: integer('tag_id').notNull().references(() => tag.id, { onDelete: 'cascade' }),
		lang: text('lang').notNull().references(() => siteLanguage.code),
		name: text('name').notNull()
	},
	(t) => [uniqueIndex('tag_translation_tag_id_lang_idx').on(t.tagId, t.lang)]
);

// ── Note Relations ────────────────────────────────────────────────────────────

export const noteCategory = pgTable(
	'note_category',
	{
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		categoryId: integer('category_id').notNull().references(() => category.id, { onDelete: 'cascade' }),
		position: integer('position').notNull().default(0)
	},
	(t) => [primaryKey({ columns: [t.noteId, t.categoryId] })]
);

export const noteTag = pgTable(
	'note_tag',
	{
		noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id').notNull().references(() => tag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.noteId, t.tagId] })]
);

// ── Note Media ────────────────────────────────────────────────────────────────

export const noteMedia = pgTable('note_media', {
	id: serial('id').primaryKey(),
	noteId: integer('note_id').notNull().references(() => note.id, { onDelete: 'cascade' }),
	lang: text('lang').references(() => siteLanguage.code),
	url: text('url').notNull(),
	filename: text('filename').notNull(),
	mediaType: text('media_type').notNull(),
	sizeBytes: integer('size_bytes'),
	downloadable: boolean('downloadable').notNull().default(false),
	downloadLabel: text('download_label'),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

// ── Media ─────────────────────────────────────────────────────────────────────

export const mediaAlbum = pgTable('media_album', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	description: text('description'),
	coverUrl: text('cover_url'),
	blurDataUrl: text('blur_data_url'),
	position: integer('position').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const mediaItem = pgTable('media_item', {
	id: serial('id').primaryKey(),
	albumId: integer('album_id').references(() => mediaAlbum.id, { onDelete: 'set null' }),
	title: text('title').notNull(),
	description: text('description'),
	notes: text('notes'),
	mediaType: text('media_type').notNull(),
	mediaUrl: text('media_url'),
	thumbnailUrl: text('thumbnail_url'),
	blurDataUrl: text('blur_data_url'),
	previewUrl: text('preview_url'),
	youtubeId: text('youtube_id'),
	sourceUrl: text('source_url'),
	creatorName: text('creator_name'),
	creatorUrl: text('creator_url'),
	position: integer('position').notNull().default(0),
	visible: boolean('visible').notNull().default(true),
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()
});

export const mediaItemImage = pgTable('media_item_image', {
	id: serial('id').primaryKey(),
	itemId: integer('item_id').notNull().references(() => mediaItem.id, { onDelete: 'cascade' }),
	mediaUrl: text('media_url').notNull(),
	thumbnailUrl: text('thumbnail_url'),
	position: integer('position').notNull().default(0)
});

export const mediaTag = pgTable('media_tag', {
	id: serial('id').primaryKey(),
	name: text('name').notNull().unique(),
	slug: text('slug').notNull().unique()
});

export const mediaItemTag = pgTable(
	'media_item_tag',
	{
		itemId: integer('item_id').notNull().references(() => mediaItem.id, { onDelete: 'cascade' }),
		tagId: integer('tag_id').notNull().references(() => mediaTag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.itemId, t.tagId] })]
);

// ── Music (unchanged) ─────────────────────────────────────────────────────────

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
export type SiteLanguage = typeof siteLanguage.$inferSelect;
export type Note = typeof note.$inferSelect;
export type NoteTranslation = typeof noteTranslation.$inferSelect;
export type Category = typeof category.$inferSelect;
export type CategoryTranslation = typeof categoryTranslation.$inferSelect;
export type Tag = typeof tag.$inferSelect;
export type TagTranslation = typeof tagTranslation.$inferSelect;
export type NoteCategory = typeof noteCategory.$inferSelect;
export type NoteTag = typeof noteTag.$inferSelect;
export type NoteMedia = typeof noteMedia.$inferSelect;
export type MediaAlbum = typeof mediaAlbum.$inferSelect;
export type MediaItem = typeof mediaItem.$inferSelect;
export type MediaItemImage = typeof mediaItemImage.$inferSelect;
export type MediaTag = typeof mediaTag.$inferSelect;
export type MediaItemTag = typeof mediaItemTag.$inferSelect;
export type Song = typeof song.$inferSelect;
