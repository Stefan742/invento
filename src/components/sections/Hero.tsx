import { getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import type { HomePage } from '@/payload-types'

import { Illustration } from '../illustrations/Illustration'
import { ButtonLink } from '../ui'
import { Section } from './Section'

export async function Hero({ locale, home }: { locale: Locale; home: HomePage }) {
  const t = await getTranslations({ locale, namespace: 'common' })
  const th = await getTranslations({ locale, namespace: 'home' })
  const tn = await getTranslations({ locale, namespace: 'nav' })
  const facts = [...(th.raw('heroTags') as string[]), t('madeIn')]
  const defaults = t.raw('sloganWords') as string[]
  const words = [
    home.heroWord1 || defaults[0],
    home.heroWord2 || defaults[1],
    home.heroWord3 || defaults[2],
  ]

  return (
    <Section
      world="navy"
      anchor="hero"
      labelledBy="hero-title"
      className="min-h-[100dvh] pt-[var(--header-h)]"
      gears={false}
    >
      {/* Orange "inside of the box" that the scroll dive reveals. Invisible without JS. */}
      <div
        aria-hidden="true"
        data-hero-orange
        className="bg-orange pointer-events-none absolute inset-0 z-[1]"
        style={{ clipPath: 'circle(0% at 50% 50%)' }}
      />
      {/* One calm layout (owner's designs, 2026-12-11 / 12-14):
            phones and tablets: box on top, then the words, subline, facts and the button.
            lg and up: two columns, text on the left, the big closed box on the right.
          On scroll the box opens, parts pop out and the page dives into it (all sizes). */}
      <div className="container-x relative flex min-h-[calc(100dvh-var(--header-h))] flex-col justify-center py-[clamp(1rem,3svh,2.5rem)]">
        <div className="relative flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[1fr_auto_auto_auto_auto_1fr] lg:items-center lg:gap-x-[clamp(2rem,5vw,6rem)]">
          {/* The box: first on phones, the whole right column on lg. Parts pop out of it on scroll. */}
          <span
            aria-hidden="true"
            className="relative mt-[calc(min(52vw,15rem,26svh)*0.3)] mb-[clamp(1rem,3svh,2rem)] block w-[min(52vw,15rem,26svh)] self-center [--ink:var(--color-paper)] lg:col-start-2 lg:row-[1/7] lg:m-0 lg:w-[min(112%,44rem,82svh)] lg:justify-self-center lg:-mt-[6svh]"
            data-hero-box
          >
            <span data-hero-part className="absolute -top-[14%] left-[2%] block w-[24%] rotate-[-12deg] opacity-0 lg:top-[2%] lg:left-[6%] lg:w-[15%]">
              <Illustration name="gear" className="w-full" />
            </span>
            <span data-hero-part className="absolute -top-[30%] left-[38%] block w-[22%] rotate-[6deg] opacity-0 lg:-top-[4%] lg:left-[42%] lg:w-[14%]">
              <Illustration name="bulb" className="w-full" />
            </span>
            <span data-hero-part className="absolute -top-[18%] right-[0%] block w-[26%] opacity-0 lg:top-[1%] lg:right-[6%] lg:w-[16%]">
              <Illustration name="rocket" className="w-full" />
            </span>
            <span data-hero-boxart className="block [--ink:var(--color-navy)] lg:drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)]">
              <Illustration name="box-closed" className="w-full" />
            </span>
          </span>

          <h1
            id="hero-title"
            className="display flex flex-col items-start text-[clamp(3rem,min(15vw,10svh),7rem)] leading-[0.95] lg:col-start-1 lg:row-start-2 lg:text-[clamp(4rem,min(7.4vw,13svh),9rem)]"
          >
            {/* Letters are split on the server (aria-hidden) with a screen-reader copy of the word,
              so the heading reads normally and works with or without JavaScript. */}
            <span className="text-paper" data-hero-word="1">
              <span className="sr-only">{words[0]}</span>
              <span aria-hidden="true" className="inline-block whitespace-nowrap">
                {Array.from(words[0]).map((ch, i) => (
                  <span key={i} data-hero-char className="inline-block">
                    {ch}
                  </span>
                ))}
              </span>
            </span>
            <span className="relative" data-hero-word="2">
              <span
                aria-hidden="true"
                data-hero-bulb
                className="absolute -top-[0.3em] -right-[0.42em] hidden w-[0.4em] rotate-[14deg] lg:block"
              >
                <Illustration name="bulb" className="w-full" />
              </span>
              <span className="text-orange" data-hero-spot>
                {words[1]}
              </span>
            </span>
            <span className="text-paper relative inline-block" data-hero-word="3">
              {words[2]}
              <span
                aria-hidden="true"
                data-hero-underline
                className="absolute -bottom-[0.03em] left-0 hidden h-[0.06em] w-[92%] origin-left rounded-full bg-current lg:block"
              />
              <span
                aria-hidden="true"
                data-hero-rocket
                className="absolute -bottom-[0.25em] left-0 hidden w-[0.45em] opacity-0 lg:block"
              >
                <Illustration name="rocket" className="w-full rotate-[55deg]" />
              </span>
            </span>
          </h1>

          <p
            data-hero-sub
            className="relative z-10 mt-[clamp(1rem,3svh,2rem)] text-lg font-medium sm:max-w-xl sm:text-2xl sm:font-semibold lg:col-start-1 lg:row-start-3 lg:max-w-[32rem] lg:text-[clamp(1.2rem,1.5vw,1.6rem)] lg:leading-snug"
          >
            {home.heroSubline || th('heroSubline')}
          </p>

          <p data-hero-sub className="text-paper/70 relative z-10 mt-3 text-sm lg:col-start-1 lg:row-start-4 lg:mt-4 lg:text-base">
            {facts.join(' · ')}
          </p>

          <div
            data-hero-sub
            data-sticker-avoid
            className="relative z-10 mt-[clamp(1.25rem,3.5svh,2rem)] flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 lg:col-start-1 lg:row-start-5"
          >
            <ButtonLink href="/kits" variant="orange" className="w-full text-lg sm:w-auto">
              {t('seeTheBoxes')}
            </ButtonLink>
            <a
              href="#how-it-works"
              className="inline-flex min-h-12 items-center gap-2 self-center font-semibold underline underline-offset-4 sm:self-auto"
            >
              {tn('howItWorks')} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </Section>
  )
}

export async function Intro({ locale, home }: { locale: Locale; home: HomePage }) {
  const th = await getTranslations({ locale, namespace: 'home' })
  return (
    <Section world="orange" id="intro" anchor="intro" side="left">
      <div className="container-x grid items-center gap-10 py-24 sm:py-32 lg:grid-cols-[1fr_auto]">
        <p
          className="max-w-[24ch] text-[clamp(1.75rem,4.6vw,3.6rem)] leading-[1.1] font-bold"
          data-track-anchor="intro-loop"
        >
          {home.intro || th('intro')}
        </p>
        <div aria-hidden="true" data-intro-catapult className="relative mx-auto w-56 sm:w-72">
          <Illustration name="catapult" className="w-full" />
          <Illustration name="marble" className="absolute -top-10 left-2 w-12" />
        </div>
      </div>
    </Section>
  )
}
