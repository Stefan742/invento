import { z } from 'zod'

import { AGE_MAX, AGE_MIN, DIPLOMA_TITLES } from './hall'
import { normalisePhone } from './order'

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024

/** Letters (any alphabet), spaces, hyphens and apostrophes. */
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' ’-]*$/u

const ticked = (v: unknown) => v === 'on' || v === 'true'

/** The text fields of the "send your build" form (multipart form data, so everything is a string). */
export const hallEntrySchema = z
  .object({
    childName: z.string().trim().min(1, { error: 'required' }).max(30, { error: 'tooLong' }).regex(NAME, { error: 'name' }),
    age: z.coerce.number({ error: 'age' }).int({ error: 'age' }).min(AGE_MIN, { error: 'age' }).max(AGE_MAX, { error: 'age' }),
    diplomaTitle: z.enum(DIPLOMA_TITLES).catch('mal'),
    buildTitle: z.string().trim().max(60, { error: 'tooLong' }).catch(''),
    kit: z.coerce.number().int().positive().nullable().catch(null),
    contactMethod: z.enum(['viber', 'email']).catch('viber'),
    contact: z.string().trim().min(1, { error: 'required' }).max(160, { error: 'tooLong' }),
    consent: z.preprocess(ticked, z.literal(true, { error: 'consent' })),
    consentSocial: z.preprocess(ticked, z.boolean()),
    locale: z.enum(['mk', 'en']).catch('mk'),
  })
  .transform((v, ctx) => {
    if (v.contactMethod === 'viber') {
      const phone = normalisePhone(v.contact)
      if (phone) return { ...v, contact: phone }
      ctx.addIssue({ code: 'custom', path: ['contact'], message: 'phone' })
    } else if (!z.email().safeParse(v.contact).success) {
      ctx.addIssue({ code: 'custom', path: ['contact'], message: 'email' })
    }
    return v
  })
