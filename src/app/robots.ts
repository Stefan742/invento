import type { MetadataRoute } from 'next'

import { hideFromSearch, siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  if (hideFromSearch()) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/*/order/', '/*/diploma/'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
