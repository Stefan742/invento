import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "site_name" SET DEFAULT 'SKLOPI';
   UPDATE "site_settings" SET "site_name" = 'SKLOPI' WHERE "site_name" = 'INVENTO';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "site_name" SET DEFAULT 'INVENTO';`)
}
