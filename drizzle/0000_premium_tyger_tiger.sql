CREATE TABLE "category" (
	"id" serial PRIMARY KEY NOT NULL,
	"parent_id" integer,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category_translation" (
	"id" serial PRIMARY KEY NOT NULL,
	"category_id" integer NOT NULL,
	"lang" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_album" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"cover_url" text,
	"blur_data_url" text,
	"external_url" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_album_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "media_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"album_id" integer,
	"title" text NOT NULL,
	"description" text,
	"notes" text,
	"media_type" text NOT NULL,
	"media_url" text,
	"thumbnail_url" text,
	"blur_data_url" text,
	"preview_url" text,
	"youtube_id" text,
	"source_url" text,
	"creator_name" text,
	"creator_url" text,
	"position" integer DEFAULT 0 NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_item_image" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"media_url" text NOT NULL,
	"thumbnail_url" text,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_item_tag" (
	"item_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "media_item_tag_item_id_tag_id_pk" PRIMARY KEY("item_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "media_tag" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	CONSTRAINT "media_tag_name_unique" UNIQUE("name"),
	CONSTRAINT "media_tag_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "music_album" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"artist" text,
	"year" integer,
	"thumbnail_url" text,
	"blur_data_url" text,
	"spotify_url" text,
	"apple_music_url" text,
	"youtube_url" text,
	"tidal_url" text,
	"soundcloud_url" text,
	"bandcamp_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "music_album_song" (
	"album_id" integer NOT NULL,
	"song_id" integer NOT NULL,
	"track_number" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "music_album_song_album_id_song_id_pk" PRIMARY KEY("album_id","song_id")
);
--> statement-breakpoint
CREATE TABLE "note" (
	"id" serial PRIMARY KEY NOT NULL,
	"highlighted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_category" (
	"note_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "note_category_note_id_category_id_pk" PRIMARY KEY("note_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "note_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"note_id" integer NOT NULL,
	"lang" text,
	"url" text NOT NULL,
	"filename" text NOT NULL,
	"media_type" text NOT NULL,
	"size_bytes" integer,
	"downloadable" boolean DEFAULT false NOT NULL,
	"download_label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_tag" (
	"note_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	CONSTRAINT "note_tag_note_id_tag_id_pk" PRIMARY KEY("note_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "note_translation" (
	"id" serial PRIMARY KEY NOT NULL,
	"note_id" integer NOT NULL,
	"lang" text NOT NULL,
	"slug" text NOT NULL,
	"title" text DEFAULT 'Untitled Note' NOT NULL,
	"description" text,
	"content" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"reading_time_minutes" integer DEFAULT 0 NOT NULL,
	"published_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "note_translation_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_language" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "song" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"artist" text NOT NULL,
	"album" text,
	"year" integer,
	"moods" text[] DEFAULT '{}' NOT NULL,
	"genres" text[] DEFAULT '{}' NOT NULL,
	"file_url" text,
	"full_duration" integer,
	"preview_url" text,
	"external_url" text,
	"thumbnail_url" text,
	"blur_data_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "song_snippet" (
	"id" serial PRIMARY KEY NOT NULL,
	"song_id" integer NOT NULL,
	"start_sec" integer NOT NULL,
	"end_sec" integer NOT NULL,
	"cdn_url" text NOT NULL,
	"label" text,
	"album_preview_offset_start" integer,
	"album_preview_offset_end" integer,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tag" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	CONSTRAINT "tag_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tag_translation" (
	"id" serial PRIMARY KEY NOT NULL,
	"tag_id" integer NOT NULL,
	"lang" text NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	CONSTRAINT "user_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_parent_id_category_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_translation" ADD CONSTRAINT "category_translation_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_translation" ADD CONSTRAINT "category_translation_lang_site_language_code_fk" FOREIGN KEY ("lang") REFERENCES "public"."site_language"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_item" ADD CONSTRAINT "media_item_album_id_media_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."media_album"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_item_image" ADD CONSTRAINT "media_item_image_item_id_media_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_item_tag" ADD CONSTRAINT "media_item_tag_item_id_media_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."media_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_item_tag" ADD CONSTRAINT "media_item_tag_tag_id_media_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."media_tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_album_song" ADD CONSTRAINT "music_album_song_album_id_music_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."music_album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_album_song" ADD CONSTRAINT "music_album_song_song_id_song_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_category" ADD CONSTRAINT "note_category_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_category" ADD CONSTRAINT "note_category_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_media" ADD CONSTRAINT "note_media_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_media" ADD CONSTRAINT "note_media_lang_site_language_code_fk" FOREIGN KEY ("lang") REFERENCES "public"."site_language"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_tag" ADD CONSTRAINT "note_tag_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_tag" ADD CONSTRAINT "note_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_translation" ADD CONSTRAINT "note_translation_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_translation" ADD CONSTRAINT "note_translation_lang_site_language_code_fk" FOREIGN KEY ("lang") REFERENCES "public"."site_language"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "song_snippet" ADD CONSTRAINT "song_snippet_song_id_song_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag_translation" ADD CONSTRAINT "tag_translation_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag_translation" ADD CONSTRAINT "tag_translation_lang_site_language_code_fk" FOREIGN KEY ("lang") REFERENCES "public"."site_language"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "category_translation_category_id_lang_idx" ON "category_translation" USING btree ("category_id","lang");--> statement-breakpoint
CREATE UNIQUE INDEX "category_translation_lang_slug_idx" ON "category_translation" USING btree ("lang","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "note_translation_note_id_lang_idx" ON "note_translation" USING btree ("note_id","lang");--> statement-breakpoint
CREATE UNIQUE INDEX "tag_translation_tag_id_lang_idx" ON "tag_translation" USING btree ("tag_id","lang");