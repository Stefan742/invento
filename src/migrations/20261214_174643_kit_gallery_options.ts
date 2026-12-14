import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_kits_gallery_style" AS ENUM('scroll', 'carousel');
  CREATE TYPE "public"."enum__kits_v_version_gallery_style" AS ENUM('scroll', 'carousel');
  ALTER TABLE "kits" ADD COLUMN "gallery_style" "enum_kits_gallery_style" DEFAULT 'scroll';
  ALTER TABLE "kits" ADD COLUMN "gallery_autoplay" boolean DEFAULT false;
  ALTER TABLE "kits" ADD COLUMN "gallery_interval" numeric DEFAULT 4;
  ALTER TABLE "_kits_v" ADD COLUMN "version_gallery_style" "enum__kits_v_version_gallery_style" DEFAULT 'scroll';
  ALTER TABLE "_kits_v" ADD COLUMN "version_gallery_autoplay" boolean DEFAULT false;
  ALTER TABLE "_kits_v" ADD COLUMN "version_gallery_interval" numeric DEFAULT 4;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kits" DROP COLUMN "gallery_style";
  ALTER TABLE "kits" DROP COLUMN "gallery_autoplay";
  ALTER TABLE "kits" DROP COLUMN "gallery_interval";
  ALTER TABLE "_kits_v" DROP COLUMN "version_gallery_style";
  ALTER TABLE "_kits_v" DROP COLUMN "version_gallery_autoplay";
  ALTER TABLE "_kits_v" DROP COLUMN "version_gallery_interval";
  DROP TYPE "public"."enum_kits_gallery_style";
  DROP TYPE "public"."enum__kits_v_version_gallery_style";`)
}
