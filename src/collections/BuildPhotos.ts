import { randomBytes } from 'crypto'
import path from 'path'

import type { CollectionConfig } from 'payload'

import { hasAdmin, isAdmin } from '../access'

/**
 * Photos families send for the Hall of Fame. Kept apart from `media` (which is fully public):
 * a photo here can be opened by others only while its entry is approved. `approved` is set by
 * the entry's hooks, never by hand. Stored under /media so it sits on the same disk (volume).
 */
export const BuildPhotos: CollectionConfig = {
  slug: 'build-photos',
  labels: { singular: 'Family photo', plural: 'Family photos' },
  admin: { hidden: true },
  access: {
    read: ({ req }) => (hasAdmin(req) ? true : { approved: { equals: true } }),
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        // Unguessable file names, and no original name (phones put dates and places in it).
        if ((operation === 'create' || operation === 'update') && req.file) {
          const ext = path.extname(req.file.name).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg'
          req.file.name = `gradba-${randomBytes(12).toString('hex')}${ext}`
        }
        return args
      },
    ],
  },
  fields: [{ name: 'approved', type: 'checkbox', defaultValue: false, index: true, admin: { readOnly: true } }],
  upload: {
    staticDir: 'media/build-photos',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    // Re-encoding also removes the photo's hidden data (GPS position, phone model, time).
    formatOptions: { format: 'webp', options: { quality: 82 } },
    resizeOptions: { width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true },
    imageSizes: [
      { name: 'card', width: 800, height: 800, fit: 'cover', formatOptions: { format: 'webp' } },
    ],
    adminThumbnail: 'card',
    focalPoint: false,
    // Short cache: a photo taken down on a parent's request disappears quickly.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, max-age=300')
      headers.set('X-Robots-Tag', 'noimageindex')
      return headers
    },
  },
}
