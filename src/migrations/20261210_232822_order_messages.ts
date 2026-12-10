import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { fillOrderMessageDefaults } from '../lib/order-messages-defaults'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_confirmed" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_in_production" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_shipped" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_delivered" varchar;`)
  // Starting texts for the new messages (and the new thank-you note if the old seed text is unchanged).
  await fillOrderMessageDefaults(payload, req)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_confirmed";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_in_production";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_shipped";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_delivered";`)
}
