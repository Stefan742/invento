import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { BuildEntries } from './collections/BuildEntries'
import { BuildPhotos } from './collections/BuildPhotos'
import { Builds } from './collections/Builds'
import { FAQs } from './collections/FAQs'
import { ContactMessages } from './collections/ContactMessages'
import { Kits } from './collections/Kits'
import { MAX_UPLOAD_BYTES, Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Pages } from './collections/Pages'
import { Testimonials } from './collections/Testimonials'
import { Users } from './collections/Users'
import { HomePage } from './globals/HomePage'
import { InstagramStudio } from './globals/InstagramStudio'
import { SiteSettings } from './globals/SiteSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Without RESEND_API_KEY (local dev) Payload writes emails to the console instead of sending them.
if (process.env.RESEND_API_KEY && !process.env.EMAIL_FROM_ADDRESS) {
  console.warn(
    '[email] RESEND_API_KEY is set but EMAIL_FROM_ADDRESS is not: emails would come from orders@example.com and be rejected. Set EMAIL_FROM_ADDRESS to an address on your verified domain.',
  )
}
if (process.env.NODE_ENV === 'production' && !process.env.RESEND_API_KEY) {
  console.warn('[email] RESEND_API_KEY is not set: no emails are sent (orders and messages are still saved in the admin).')
}
const email = process.env.RESEND_API_KEY
  ? resendAdapter({
      apiKey: process.env.RESEND_API_KEY,
      defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || 'orders@example.com',
      defaultFromName: process.env.EMAIL_FROM_NAME || 'SKLOPI',
    })
  : undefined

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · SKLOPI admin' },
    components: {
      afterNavLinks: ['/components/admin/studio/StudioNavLink#StudioNavLink'],
      views: {
        studio: { Component: '/components/admin/studio/StudioView#StudioView', path: '/studio' },
      },
    },
    importMap: { baseDir: path.resolve(dirname) },
  },
  // Collection order defines the order inside each admin nav group.
  collections: [Kits, Orders, ContactMessages, Pages, FAQs, Testimonials, Builds, Media, BuildEntries, BuildPhotos, Users],
  globals: [HomePage, SiteSettings, InstagramStudio],
  localization: {
    locales: [
      { code: 'mk', label: 'Македонски' },
      { code: 'en', label: 'English' },
    ],
    defaultLocale: 'mk',
    fallback: true,
  },
  editor: lexicalEditor(),
  email,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || '' },
    // Dev uses schema push; production must run `pnpm migrate`.
    push: process.env.NODE_ENV !== 'production',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  upload: {
    limits: { fileSize: MAX_UPLOAD_BYTES },
  },
  graphQL: { disable: true },
  cors: [process.env.NEXT_PUBLIC_SITE_URL || ''].filter(Boolean),
  csrf: [process.env.NEXT_PUBLIC_SITE_URL || ''].filter(Boolean),
  sharp,
  plugins: [
    // Production media lives in S3-compatible storage (Cloudflare R2). Without S3_BUCKET
    // (local dev) files stay on disk in /media. Files are still served through Payload's
    // /api/media/file/* route, so access control, image URLs and the CSP stay the same.
    s3Storage({
      enabled: Boolean(process.env.S3_BUCKET),
      alwaysInsertFields: true, // same DB schema with and without the plugin (dev = prod migrations)
      // Family photos get their own folder, so the public `media` route can never serve them.
      collections: { media: true, 'build-photos': { prefix: 'build-photos' } },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT || undefined,
        region: process.env.S3_REGION || 'auto',
        forcePathStyle: Boolean(process.env.S3_ENDPOINT),
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
})
