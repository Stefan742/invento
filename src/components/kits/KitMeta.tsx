import { getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { getStockBar } from '@/lib/availability'
import { formatPrice } from '@/lib/format'
import type { Kit } from '@/payload-types'

import { Chip, GearRating, StockBar, cx } from '../ui'

export async function KitPrice({ kit, locale, className }: { kit: Kit; locale: Locale; className?: string }) {
  const t = await getTranslations({ locale, namespace: 'common' })
  return (
    <p className={cx('font-bold', className)}>
      {typeof kit.priceMKD === 'number'
        ? t('priceMKD', { price: formatPrice(kit.priceMKD, locale) })
        : t('priceSoon')}
    </p>
  )
}

export async function KitChips({ kit, locale }: { kit: Kit; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'common' })
  const difficulty = kit.difficulty ?? 1
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Chip>{t('ages', { min: kit.ageMin ?? 6, max: kit.ageMax ?? 12 })}</Chip>
      {kit.buildTimeMinutes ? <Chip>⏱ {t('minutes', { n: kit.buildTimeMinutes })}</Chip> : null}
      <Chip>
        <GearRating value={difficulty} label={t('difficultyValue', { n: difficulty })} />
      </Chip>
    </div>
  )
}

/** Stock bar and lead time of a kit that can be ordered. Shows only what the owner filled in. */
export async function KitAvailability({ kit, locale }: { kit: Kit; locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'common' })
  const bar = getStockBar(kit)
  if (!bar && !kit.leadTimeText) return null
  return (
    <div className="space-y-2">
      {bar ? <StockBar remaining={bar.remaining} total={bar.total} label={t('stockLeft', { n: bar.remaining, total: bar.total })} /> : null}
      {kit.leadTimeText ? <p className="text-sm font-semibold">{kit.leadTimeText}</p> : null}
    </div>
  )
}
