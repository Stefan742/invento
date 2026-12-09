import type { Metadata } from 'next'

import { defaultLocale, locales, type Locale } from '@/i18n/routing'

/**
 * NOINDEX=true keeps search engines away (test sites on a temporary address): robots.txt
 * disallows everything, every page gets a noindex meta tag and every response an X-Robots-Tag.
 */
export function hideFromSearch(env: Record<string, string | undefined> = process.env): boolean {
  return env.NOINDEX === 'true'
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')
}

/** Normalise a locale-less path like "/kits" or "" to "/kits" / "". */
function clean(path: string): string {
  if (!path || path === '/') return ''
  return '/' + path.replace(/^\/+|\/+$/g, '')
}

export function localizedPath(locale: Locale, path = ''): string {
  return `/${locale}${clean(path)}`
}

export function absoluteUrl(locale: Locale, path = ''): string {
  return `${siteUrl()}${localizedPath(locale, path)}`
}

/** canonical + hreflang alternates (incl. x-default → mk) for a locale-less path. */
export function alternatesFor(locale: Locale, path = ''): Metadata['alternates'] {
  const languages: Record<string, string> = {}
  for (const l of locales) languages[l] = absoluteUrl(l, path)
  languages['x-default'] = absoluteUrl(defaultLocale, path)
  return { canonical: absoluteUrl(locale, path), languages }
}

type MetaInput = {
  locale: Locale
  path?: string
  title?: string | null
  description?: string | null
  image?: { url: string; width?: number; height?: number; alt?: string } | null
}

/** Branded fallback share image (src/app/og.png/route.tsx), for pages without an image of their own. */
export const DEFAULT_OG_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: 'SKLOPI: Build. Discover. Create.' }

export function buildMetadata({ locale, path = '', title, description, image }: MetaInput): Metadata {
  const url = absoluteUrl(locale, path)
  // Always set an image: a page's openGraph replaces the parent's, image included.
  const img = image ?? DEFAULT_OG_IMAGE
  return {
    title: title || undefined,
    description: description || undefined,
    alternates: alternatesFor(locale, path),
    openGraph: {
      type: 'website',
      url,
      siteName: 'SKLOPI',
      locale: locale === 'mk' ? 'mk_MK' : 'en_GB',
      title: title || undefined,
      description: description || undefined,
      images: [{ url: img.url, width: img.width, height: img.height, alt: img.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: title || undefined,
      description: description || undefined,
      images: [img.url],
    },
  }
}

/** Absolute URL for a site-relative path (structured data must use full URLs). */
export function absoluteAssetUrl(src: string): string {
  return /^https?:\/\//.test(src) ? src : `${siteUrl()}${src.startsWith('/') ? '' : '/'}${src}`
}

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }

/**
 * A short plain-text excerpt of a rich-text (Lexical) document, for meta descriptions of
 * pages whose owner left the SEO description empty. Cut at a word boundary.
 */
export function richTextExcerpt(content: unknown, max = 155): string | null {
  const parts: string[] = []
  const walk = (n: LexicalNode | undefined) => {
    if (!n) return
    if (typeof n.text === 'string') parts.push(n.text)
    for (const c of n.children ?? []) walk(c)
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'listitem') parts.push(' ')
  }
  walk((content as { root?: LexicalNode } | null)?.root)
  const text = parts.join('').replace(/\s+/g, ' ').trim()
  if (!text) return null
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).trimEnd()}…`
}

/** Safely embed JSON-LD (escapes `<` so a value cannot close the script tag). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
