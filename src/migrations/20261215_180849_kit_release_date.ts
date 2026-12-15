import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kits" ADD COLUMN "release_date" timestamp(3) with time zone;
  ALTER TABLE "_kits_v" ADD COLUMN "version_release_date" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "kits" DROP COLUMN "release_date";
  ALTER TABLE "_kits_v" DROP COLUMN "version_release_date";`)
}
