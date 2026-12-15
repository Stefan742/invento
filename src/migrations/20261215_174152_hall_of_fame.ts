import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_build_entries_diploma_title" AS ENUM('mal', 'mala');
  CREATE TYPE "public"."enum_build_entries_contact_method" AS ENUM('viber', 'email');
  CREATE TYPE "public"."enum_build_entries_locale" AS ENUM('mk', 'en');
  CREATE TYPE "public"."enum_build_entries_status" AS ENUM('waiting', 'approved', 'rejected');
  CREATE TYPE "public"."enum_build_entries_medal" AS ENUM('gold', 'silver', 'bronze', 'creative', 'neat', 'idea');
  CREATE TABLE "build_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"child_name" varchar NOT NULL,
  	"age" numeric NOT NULL,
  	"diploma_title" "enum_build_entries_diploma_title" DEFAULT 'mal' NOT NULL,
  	"build_title" varchar,
  	"kit_id" integer,
  	"contact_method" "enum_build_entries_contact_method" DEFAULT 'viber' NOT NULL,
  	"contact" varchar NOT NULL,
  	"consent_confirmed" boolean DEFAULT false,
  	"consent_social" boolean DEFAULT false,
  	"consent_at" timestamp(3) with time zone,
  	"locale" "enum_build_entries_locale" DEFAULT 'mk',
  	"status" "enum_build_entries_status" DEFAULT 'waiting' NOT NULL,
  	"medal" "enum_build_entries_medal",
  	"winner_month" timestamp(3) with time zone,
  	"diploma_sent" boolean DEFAULT false,
  	"approved_at" timestamp(3) with time zone,
  	"diploma_token" varchar,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "build_photos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"approved" boolean DEFAULT false,
  	"prefix" varchar DEFAULT 'build-photos',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "build_entries_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "build_photos_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "hall_open" boolean DEFAULT true;
  ALTER TABLE "site_settings_locales" ADD COLUMN "diploma_message" varchar;
  ALTER TABLE "build_entries" ADD CONSTRAINT "build_entries_photo_id_build_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."build_photos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "build_entries" ADD CONSTRAINT "build_entries_kit_id_kits_id_fk" FOREIGN KEY ("kit_id") REFERENCES "public"."kits"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "build_entries_photo_idx" ON "build_entries" USING btree ("photo_id");
  CREATE INDEX "build_entries_kit_idx" ON "build_entries" USING btree ("kit_id");
  CREATE INDEX "build_entries_status_idx" ON "build_entries" USING btree ("status");
  CREATE UNIQUE INDEX "build_entries_diploma_token_idx" ON "build_entries" USING btree ("diploma_token");
  CREATE INDEX "build_entries_updated_at_idx" ON "build_entries" USING btree ("updated_at");
  CREATE INDEX "build_entries_created_at_idx" ON "build_entries" USING btree ("created_at");
  CREATE INDEX "build_photos_approved_idx" ON "build_photos" USING btree ("approved");
  CREATE INDEX "build_photos_updated_at_idx" ON "build_photos" USING btree ("updated_at");
  CREATE INDEX "build_photos_created_at_idx" ON "build_photos" USING btree ("created_at");
  CREATE UNIQUE INDEX "build_photos_filename_idx" ON "build_photos" USING btree ("filename");
  CREATE INDEX "build_photos_sizes_card_sizes_card_filename_idx" ON "build_photos" USING btree ("sizes_card_filename");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_build_entries_fk" FOREIGN KEY ("build_entries_id") REFERENCES "public"."build_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_build_photos_fk" FOREIGN KEY ("build_photos_id") REFERENCES "public"."build_photos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_build_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("build_entries_id");
  CREATE INDEX "payload_locked_documents_rels_build_photos_id_idx" ON "payload_locked_documents_rels" USING btree ("build_photos_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "build_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "build_photos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "build_entries" CASCADE;
  DROP TABLE "build_photos" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_build_entries_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_build_photos_fk";
  
  DROP INDEX "payload_locked_documents_rels_build_entries_id_idx";
  DROP INDEX "payload_locked_documents_rels_build_photos_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "build_entries_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "build_photos_id";
  ALTER TABLE "site_settings" DROP COLUMN "hall_open";
  ALTER TABLE "site_settings_locales" DROP COLUMN "diploma_message";
  DROP TYPE "public"."enum_build_entries_diploma_title";
  DROP TYPE "public"."enum_build_entries_contact_method";
  DROP TYPE "public"."enum_build_entries_locale";
  DROP TYPE "public"."enum_build_entries_status";
  DROP TYPE "public"."enum_build_entries_medal";`)
}
