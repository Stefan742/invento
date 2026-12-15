import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { DEFAULT_ORDER_MESSAGES } from '../lib/confirm'
import { NEW_SUCCESS_NOTES, OLD_SUCCESS_NOTES } from '../lib/order-messages-defaults'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_confirmed" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_in_production" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_shipped" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "order_messages_delivered" varchar;`)
  // Starting texts for the new messages (and the new thank-you note if the old seed text is unchanged).
  // Plain SQL, not the Payload API: that reads with today's schema, so it would ask for columns that
  // later migrations add and break every new database.
  for (const locale of ['mk', 'en'] as const) {
    const m = DEFAULT_ORDER_MESSAGES[locale]
    await db.execute(sql`
      UPDATE "site_settings_locales" SET
        "order_messages_confirmed" = ${m.confirmed},
        "order_messages_in_production" = ${m.in_production},
        "order_messages_shipped" = ${m.shipped},
        "order_messages_delivered" = ${m.delivered},
        "order_success_note" = CASE WHEN "order_success_note" = ${OLD_SUCCESS_NOTES[locale]}
          THEN ${NEW_SUCCESS_NOTES[locale]} ELSE "order_success_note" END
      WHERE "_locale" = ${locale}::"_locales"`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_confirmed";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_in_production";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_shipped";
  ALTER TABLE "site_settings_locales" DROP COLUMN "order_messages_delivered";`)
}
