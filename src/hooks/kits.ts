import { ValidationError, type CollectionBeforeChangeHook } from 'payload'

const NEEDS_MK =
  'Fill in the Macedonian name before publishing: switch the language at the top to Македонски. You can save as a draft meanwhile. / Пред објавување внесете име на македонски (горе сменете на Македонски). Дотогаш зачувајте како нацрт.'

/**
 * A kit can only be PUBLISHED once it has a Macedonian name (the site's main language).
 * Saving in English while the Macedonian name is empty would otherwise publish a kit with a
 * blank title on the Macedonian site. Drafts are free. Only admin edits are checked: the order
 * route and the seed update kits without a user and must never be blocked by this.
 */
export const requireMacedonianName: CollectionBeforeChangeHook = async ({ data, req, originalDoc, operation }) => {
  if (!req.user) return data
  const publishing = (data?._status ?? originalDoc?._status) === 'published'
  if (!publishing) return data
  // Saving in Macedonian: the required `title` field already checks it.
  if (!req.locale || req.locale === 'mk' || req.locale === 'all') return data

  let mkTitle: string | null | undefined
  if (operation === 'update' && originalDoc?.id) {
    // No `req` here on purpose: the local API would set req.locale = 'mk' on the shared request
    // and the English save in progress would then be written into the Macedonian fields.
    const mk = await req.payload.findByID({
      collection: 'kits',
      id: originalDoc.id,
      locale: 'mk',
      fallbackLocale: false,
      draft: true,
      depth: 0,
      overrideAccess: true,
    })
    mkTitle = mk.title
  }
  if (!mkTitle?.trim()) {
    const error = new ValidationError({ collection: 'kits', errors: [{ path: 'title', message: NEEDS_MK }], req })
    // The explanation also goes in the message itself: in the production build Payload's error
    // handler can fail its `instanceof ValidationError` check (duplicated module), and then it
    // returns only the message, so the owner would just see "field is invalid: title".
    error.message = NEEDS_MK
    throw error
  }
  return data
}
