import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The owner now accepts each order and writes on Viber or Instagram. Texts saved in the database
 * change only where they are still exactly the seeded ones: [table, column, old, new].
 */
const TEXTS: [string, string, string, string | null][] = [
  ['site_settings_locales', 'order_messages_confirmed', 'Здраво {name}! Вашата нарачка {ref} е примена и ја подготвуваме:\n{items}\nПлаќате {total} при достава. Ви благодариме!', 'Здраво {name}! Вашата нарачка {ref} е прифатена и ја подготвуваме:\n{items}\nПлаќате при достава: {total}. Ви благодариме!'],
  ['site_settings_locales', 'order_messages_confirmed', "Hi {name}! Your order {ref} is in and we're preparing it:\n{items}\nYou pay {total} on delivery. Thank you!", "Hi {name}! Your order {ref} is accepted and we're preparing it:\n{items}\nYou pay on delivery: {total}. Thank you!"],
  ['site_settings_locales', 'order_messages_shipped', 'Здраво {name}! Вашата пратка {ref} е на пат до {address}. Плаќате {total} при достава.', 'Здраво {name}! Вашата пратка {ref} е на пат до {address}. Плаќате при достава: {total}.'],
  ['site_settings_locales', 'order_messages_shipped', 'Hi {name}! Your parcel {ref} is on its way to {address}. You pay {total} on delivery.', 'Hi {name}! Your parcel {ref} is on its way to {address}. You pay on delivery: {total}.'],
  // The "order sent" page and the totals have their own sentences now; these stay for the owner's extras.
  ['site_settings_locales', 'order_success_note', 'Нарачката е примена. Ќе ви пишеме на Viber кога ќе ја подготвиме и кога ќе тргне. Плаќате при достава.', null],
  ['site_settings_locales', 'order_success_note', "Your order is in. We'll message you on Viber when it's ready and on its way. You pay on delivery.", null],
  ['site_settings_locales', 'shipping_note', 'Цената на доставата ја потврдуваме на Viber.', null],
  ['site_settings_locales', 'shipping_note', 'We confirm the delivery cost on Viber.', null],
  ...['home_page_how_it_works_locales', '_home_page_v_version_how_it_works_locales'].flatMap((table): [string, string, string, string][] => [
    [table, 'title', 'Потврда на Viber', 'Ти пишуваме'],
    [table, 'body', 'Ќе ти пишеме за детали и испорака.', 'На Viber или Instagram, штом ја прифатиме нарачката.'],
    [table, 'title', 'We confirm on Viber', 'We write to you'],
    [table, 'body', "We'll message you the details and delivery.", 'On Viber or Instagram, once we accept your order.'],
  ]),
  ['faqs_locales', 'answer', 'Додајте кутија во кошничката и испратете ја кратката форма. Ќе ви пишеме на Viber за да ја потврдиме нарачката и деталите за достава.', 'Додајте кутија во кошничката и испратете ја кратката форма. Ќе ви пишеме на Viber или Instagram кога ќе ја прифатиме нарачката.'],
  ['faqs_locales', 'answer', 'Add a box to your cart and send the short form. We will message you on Viber to confirm the order and the delivery details.', "Add a box to your cart and send the short form. We'll write to you on Viber or Instagram once we accept the order."],
  ['faqs_locales', 'answer', 'Цената на доставата ја потврдуваме на Viber кога ја потврдуваме нарачката.', 'Ако цената на доставата не е прикажана во кошничката, ќе ви ја напишеме кога ќе ја прифатиме нарачката, пред да ја пратиме.'],
  ['faqs_locales', 'answer', 'We confirm the delivery cost on Viber when we confirm your order.', "If the delivery price isn't shown in the cart, we'll write it to you when we accept the order, before we ship it."],
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_orders_preferred_contact" ADD VALUE 'instagram' BEFORE 'phone';
  ALTER TABLE "orders" ADD COLUMN "instagram" varchar;`)
  for (const [table, column, from, to] of TEXTS) {
    await db.execute(sql`UPDATE ${sql.identifier(table)} SET ${sql.identifier(column)} = ${to} WHERE ${sql.identifier(column)} = ${from}`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ALTER COLUMN "preferred_contact" SET DATA TYPE text;
  ALTER TABLE "orders" ALTER COLUMN "preferred_contact" SET DEFAULT 'viber'::text;
  UPDATE "orders" SET "preferred_contact" = 'viber' WHERE "preferred_contact" = 'instagram';
  DROP TYPE "public"."enum_orders_preferred_contact";
  CREATE TYPE "public"."enum_orders_preferred_contact" AS ENUM('viber', 'phone', 'email');
  ALTER TABLE "orders" ALTER COLUMN "preferred_contact" SET DEFAULT 'viber'::"public"."enum_orders_preferred_contact";
  ALTER TABLE "orders" ALTER COLUMN "preferred_contact" SET DATA TYPE "public"."enum_orders_preferred_contact" USING "preferred_contact"::"public"."enum_orders_preferred_contact";
  ALTER TABLE "orders" DROP COLUMN "instagram";`)
}
