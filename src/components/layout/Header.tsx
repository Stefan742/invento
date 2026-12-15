import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

import { CartButton } from '../cart/CartUI'
import { SklopiLogo } from '../brand/SklopiLogo'
import { LanguageSwitch } from './LanguageSwitch'
import { MobileMenu } from './MobileMenu'
import { NavLinks } from './NavLinks'

export async function navItems(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'nav' })
  return [
    { href: '/kits', label: t('kits') },
    { href: { pathname: '/', hash: 'how-it-works' }, label: t('howItWorks') },
    { href: '/gallery', label: t('gallery') },
    // The bar has no room for a sixth link at lg; the mobile menu and footer always show it.
    { href: '/hall-of-fame', label: t('hall'), wideOnly: true },
    { href: '/faq', label: t('faq') },
    { href: '/contact', label: t('contact') },
  ]
}

/**
 * SKLOPI wordmark. Letters follow the text colour (paper on the navy bar, navy on the pill);
 * the robot head tilts on hover. The antenna makes the art taller above the letters than below,
 * so it is lifted by 13 % of its height to put the letters (not the whole drawing) in the middle.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`group/logo flex items-center ${className}`}>
      <SklopiLogo
        idPrefix="hdr"
        className="ml-1.5 h-9 w-auto -translate-y-[13%] sm:h-10 [&_[data-robot]]:origin-[793px_510px] [&_[data-robot]]:transition-transform [&_[data-robot]]:duration-300 [&_[data-robot]]:ease-[var(--ease-back)] group-hover/logo:[&_[data-robot]]:-rotate-6 motion-reduce:[&_[data-robot]]:transition-none"
      />
    </span>
  )
}

/**
 * Two-state header. At the top of the page it is a full-width navy bar that blends into the
 * navy hero; once the page scrolls (MotionRoot sets `data-scrolled`) the bar fades away and the
 * controls sit in a floating paper "sticker" pill that stays on screen. Only opacity and
 * transform animate. Without JS it simply stays the navy bar.
 * Pages pad their first block by --header-h, since the header overlays it.
 */
export async function Header({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'nav' })
  const tc = await getTranslations({ locale, namespace: 'common' })
  const items = await navItems(locale)

  return (
    <header
      data-site-header
      className="group/header pointer-events-none sticky top-0 z-40 -mb-[var(--header-h)] h-[var(--header-h)]"
    >
      <div
        aria-hidden="true"
        className="bg-navy absolute inset-0 transition-opacity duration-300 group-data-[scrolled]/header:opacity-0 motion-reduce:transition-none"
      />
      <div className="container-x relative flex h-full items-center">
        <div className="text-paper group-data-[scrolled]/header:text-navy pointer-events-auto relative isolate flex h-14 w-full items-center justify-between gap-3 pr-1.5 pl-4 [--ink-contrast:var(--color-navy)] [--ink:var(--color-paper)] group-data-[scrolled]/header:[--ink-contrast:var(--color-paper)] group-data-[scrolled]/header:[--ink:var(--color-navy)]">
          <span
            aria-hidden="true"
            className="bg-paper border-navy absolute inset-0 -z-10 -translate-y-2 scale-95 rounded-full border-[3px] opacity-0 shadow-[4px_4px_0_0_var(--color-navy)] transition duration-300 ease-[var(--ease-back)] group-data-[scrolled]/header:translate-y-0 group-data-[scrolled]/header:scale-100 group-data-[scrolled]/header:opacity-100 motion-reduce:transition-none"
          />
          <Link href="/" aria-label="SKLOPI, home" className="rounded-full">
            <Logo />
          </Link>
          <nav aria-label={t('main')} className="hidden lg:block">
            <NavLinks items={items} />
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitch label={tc('language')} variant="pill" className="hidden sm:flex" />
            <CartButton />
            <MobileMenu
              items={items}
              openLabel={tc('openMenu')}
              closeLabel={tc('closeMenu')}
              menuLabel={tc('menu')}
            >
              <LanguageSwitch label={tc('language')} className="display text-4xl" />
            </MobileMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
