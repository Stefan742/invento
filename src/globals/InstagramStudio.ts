import type { GlobalConfig } from 'payload'

import { isAdmin } from '../access'

/**
 * Storage for the Instagram studio (/admin/studio): the owner's edited texts and captions per
 * template, as JSON. Hidden from the nav; the studio page reads and writes it.
 */
export const InstagramStudio: GlobalConfig = {
  slug: 'instagram-studio',
  label: 'Instagram studio',
  admin: { hidden: true },
  access: { read: isAdmin, update: isAdmin },
  fields: [{ name: 'texts', type: 'json' }],
}
