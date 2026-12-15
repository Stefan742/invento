import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** The "accepted" message gets the link to the customer's order page, unless the owner rewrote it. */
const TEXTS: [string, string][] = [
  [
    'Здраво {name}! Вашата нарачка {ref} е прифатена и ја подготвуваме:\n{items}\nПлаќате при достава: {total}. Ви благодариме!',
    'Здраво {name}! Вашата нарачка {ref} е прифатена и ја подготвуваме:\n{items}\nПлаќате при достава: {total}.\nСледете ја нарачката тука: {link}\nВи благодариме!',
  ],
  [
    "Hi {name}! Your order {ref} is accepted and we're preparing it:\n{items}\nYou pay on delivery: {total}. Thank you!",
    "Hi {name}! Your order {ref} is accepted and we're preparing it:\n{items}\nYou pay on delivery: {total}.\nFollow your order here: {link}\nThank you!",
  ],
]

const replace = async (db: MigrateUpArgs['db'], pairs: [string, string][]) => {
  for (const [from, to] of pairs)
    await db.execute(sql`UPDATE "site_settings_locales" SET "order_messages_confirmed" = ${to} WHERE "order_messages_confirmed" = ${from}`)
}

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await replace(db, TEXTS)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await replace(
    db,
    TEXTS.map(([from, to]) => [to, from]),
  )
}
