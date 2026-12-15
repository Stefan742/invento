import config from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPayload } from 'payload'

import { Illustration } from '@/components/illustrations/Illustration'
import type { Locale } from '@/i18n/routing'
import { contactLinks } from '@/lib/contact'
import { getSiteSettings } from '@/lib/data'
import { formatPrice } from '@/lib/format'
import { getOrderByToken } from '@/lib/orders-server'

type Props = { params: Promise<{ locale: Locale; token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'success' })
  // Private, unguessable URL: never indexed, never sent as a referrer.
  return { title: t('pageTitle'), robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

const STAGES = ['new', 'confirmed', 'in_production', 'shipped', 'delivered'] as const

/**
 * Right after ordering: "order sent" and what happens next. Later, through the link in the owner's
 * message: where the order is now. The customer has nothing to do, copy or confirm.
 */
export default async function OrderSuccessPage({ params }: Props) {
  const { locale, token } = await params
  setRequestLocale(locale)
  const payload = await getPayload({ config })
  const order = await getOrderByToken(payload, token)
  if (!order) notFound()

  const [t, tc, tcart, to, settings] = await Promise.all([
    getTranslations({ locale, namespace: 'success' }),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: 'cart' }),
    getTranslations({ locale, namespace: 'order' }),
    getSiteSettings(locale),
  ])
  const c = contactLinks(settings)
  const channel = to(`contact.${order.channel}`)
  const money = (n: number) => tc('priceMKD', { price: formatPrice(n, locale) })
  // The customer may open this page again later, when the order has moved on.
  const isNew = order.status === 'new'
  const stage = STAGES.findIndex((s) => s === order.status) // -1 when cancelled
  const question = [
    c.viber ? { href: c.viber, label: t('viber') } : null,
    c.instagram ? { href: c.instagram, label: t('instagram') } : null,
  ].filter((x): x is { href: string; label: string } => x !== null)

  return (
    <main id="main" className="bg-orange text-navy">
      <div className="container-x grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Illustration name="box-closed" className="w-28" />
          <h1 className="display display-lg break-words">{isNew ? t('title') : to('title')}</h1>
          <p className="max-w-2xl text-2xl font-bold" data-order-lead>
            {isNew ? t('lead', { channel }) : t(`status.${order.status as Exclude<typeof order.status, 'new'>}`)}
          </p>
          {isNew && order.channel === 'instagram' ? <p className="max-w-2xl font-semibold">{t('instagramHint')}</p> : null}
          <div className="bg-navy text-paper inline-block rounded-2xl px-6 py-4">
            <p className="text-sm font-bold tracking-widest uppercase">{t('ref')}</p>
            <p className="display text-orange text-6xl" data-order-ref>
              {order.ref}
            </p>
          </div>
          {isNew ? (
            <section aria-labelledby="next-title" className="bg-paper border-navy rounded-2xl border-[3px] p-6 shadow-[6px_6px_0_0_var(--color-navy)]">
              <h2 id="next-title" className="display text-3xl">
                {t('next')}
              </h2>
              <ol className="mt-4 space-y-3">
                {(t.raw('steps') as string[]).map((step, i) => (
                  <li key={step} className="flex items-start gap-3 font-semibold">
                    <span aria-hidden="true" className="bg-yellow border-navy grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 font-black">
                      {i + 1}
                    </span>
                    <span className="pt-1">{step.replace('{channel}', channel)}</span>
                  </li>
                ))}
              </ol>
              {settings.orderSuccessNote ? <p className="mt-4 whitespace-pre-line">{settings.orderSuccessNote}</p> : null}
            </section>
          ) : stage > 0 ? (
            <section aria-labelledby="track-title" className="bg-paper border-navy rounded-2xl border-[3px] p-6 shadow-[6px_6px_0_0_var(--color-navy)]">
              <h2 id="track-title" className="display text-3xl">
                {t('track')}
              </h2>
              <ol className="mt-5">
                {STAGES.map((s, i) => {
                  const last = i === STAGES.length - 1
                  const done = i < stage || (last && i === stage)
                  const now = i === stage
                  return (
                    <li key={s} data-stage={s} aria-current={now ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
                      {last ? null : (
                        <span aria-hidden="true" className={`absolute top-9 bottom-0 left-[1.0625rem] w-[3px] ${i < stage ? 'bg-navy' : 'bg-navy/20'}`} />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] font-black ${done ? 'bg-teal border-navy' : now ? 'bg-yellow border-navy' : 'border-navy/30 bg-white'}`}
                      >
                        {done ? '✓' : now ? '●' : ''}
                      </span>
                      <span className={`pt-1 text-lg ${now ? 'font-black' : 'font-semibold'}`}>
                        {t(`stages.${s}`)}
                        {done || now ? <span className="sr-only"> ({now ? t('now') : t('done')})</span> : null}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </section>
          ) : null}
          {question.length ? (
            <p className="flex flex-wrap items-center gap-x-4 font-semibold">
              {t('question')}
              {question.map((q) => (
                <a
                  key={q.href}
                  href={q.href}
                  className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
                  {...(q.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {q.label}
                </a>
              ))}
            </p>
          ) : null}
        </div>

        <section aria-labelledby="items-title" className="bg-paper border-navy self-start rounded-2xl border-[3px] p-6">
          <h2 id="items-title" className="display text-3xl">
            {t('items')}
          </h2>
          <ul className="divide-navy/15 mt-3 divide-y-2">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-4 py-3">
                <span className="font-semibold">
                  {i.title} × {i.quantity}
                </span>
                <span>{typeof i.price === 'number' ? money(i.price * i.quantity) : tc('priceSoon')}</span>
              </li>
            ))}
            {order.shippingFee !== null ? (
              <li className="flex justify-between gap-4 py-3">
                <span className="font-semibold">{tcart('shipping')}</span>
                <span>{money(order.shippingFee)}</span>
              </li>
            ) : null}
          </ul>
          {order.subtotal !== null ? (
            <p className="border-navy/30 mt-2 flex justify-between gap-4 border-t-2 pt-3 text-lg font-bold">
              <span>{tcart('total')}</span>
              <span data-order-total>
                {order.total !== null ? money(order.total) : tcart('plusDelivery', { total: money(order.subtotal) })}
              </span>
            </p>
          ) : null}
          {order.total === null ? <p className="mt-2 text-sm">{settings.shippingNote || tcart('deliveryLater')}</p> : null}
          <p className="mt-3 font-semibold">{to('payOnDelivery')}</p>
        </section>
      </div>
    </main>
  )
}
