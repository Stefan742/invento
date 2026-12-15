import type { CollectionConfig } from 'payload'

import { adminOnly } from '../access'
import { deletePhoto, prepareEntry, syncPhoto } from '../hooks/hall'
import { revalidateCollection, revalidateCollectionDelete } from '../hooks/revalidate'
import { AGE_MAX, AGE_MIN, DIPLOMA_TITLE_LABELS, DIPLOMA_TITLES, MEDAL_LABELS, MEDALS } from '../lib/hall'

/**
 * Builds families send for the Hall of Fame. Admin-only: it holds the parent's contact. The
 * public page reads a few safe fields through src/lib/hall-server.ts, and entries are created
 * only by the validated route /api/hall-entry (or by hand in the admin).
 */
export const BuildEntries: CollectionConfig = {
  slug: 'build-entries',
  labels: { singular: 'Kid’s build', plural: 'Kids’ builds (Hall of Fame)' },
  admin: {
    group: 'Hall of Fame',
    useAsTitle: 'childName',
    defaultColumns: ['childName', 'age', 'status', 'medal', 'diplomaSent', 'createdAt'],
    listSearchableFields: ['childName', 'buildTitle', 'contact'],
    description:
      'Photos parents send. 1. Check the photo and set the status to Approved. 2. Choose a medal if it deserves one. 3. Save, then press “Send diploma on Viber”. Deleting an entry also deletes its photo. / Фотографии од родителите. 1. Одобрете. 2. Изберете медал. 3. Зачувајте и пратете диплома.',
  },
  defaultSort: '-createdAt',
  access: adminOnly,
  hooks: {
    beforeChange: [prepareEntry],
    afterChange: [syncPhoto, revalidateCollection('build-entries')],
    afterDelete: [deletePhoto, revalidateCollectionDelete('build-entries')],
  },
  fields: [
    {
      name: 'diplomaActions',
      type: 'ui',
      admin: { components: { Field: '/components/admin/DiplomaActions#DiplomaActions' } },
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'build-photos',
      required: true,
      unique: true, // hiding or deleting one entry must never touch another child's photo
      label: 'Photo / Фотографија',
      admin: {
        description:
          'Private until you approve. Prefer photos without the child’s face. / Приватна додека не ја одобрите. Подобро без лице на дете.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'childName',
          type: 'text',
          required: true,
          maxLength: 30,
          label: 'Child’s first name / Име на детето',
          admin: { width: '40%', description: 'First name only. On the page and the diploma. / Само име.' },
        },
        { name: 'age', type: 'number', required: true, min: AGE_MIN, max: AGE_MAX, label: 'Age / Возраст', admin: { width: '20%' } },
        {
          name: 'diplomaTitle',
          type: 'select',
          required: true,
          defaultValue: 'mal',
          options: DIPLOMA_TITLES.map((value) => ({ value, label: DIPLOMA_TITLE_LABELS[value].mk })),
          label: 'On the diploma / На дипломата',
          admin: { width: '40%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'buildTitle',
          type: 'text',
          maxLength: 60,
          label: 'Name of the build / Име на градбата',
          admin: { width: '50%', description: 'Optional, shown on the page. / Опционално.' },
        },
        { name: 'kit', type: 'relationship', relationTo: 'kits', label: 'Box / Кутија', admin: { width: '50%', allowCreate: false } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Parent: never shown on the site / Родител: не се прикажува',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'contactMethod',
              type: 'select',
              required: true,
              defaultValue: 'viber',
              options: [
                { label: 'Viber', value: 'viber' },
                { label: 'Email / Е-пошта', value: 'email' },
              ],
              admin: { width: '40%' },
            },
            { name: 'contact', type: 'text', required: true, maxLength: 160, admin: { width: '60%' } },
          ],
        },
        {
          name: 'consentConfirmed',
          type: 'checkbox',
          defaultValue: false,
          label: 'Parent agreed to show the photo, first name and age on the site / Согласност за страницата',
        },
        {
          name: 'consentSocial',
          type: 'checkbox',
          defaultValue: false,
          label: 'Parent also agreed to Instagram and Facebook / Согласност и за Instagram и Facebook',
          admin: { description: 'If not ticked, do not post it on social media. / Ако не е означено, не објавувајте на социјални мрежи.' },
        },
        { name: 'consentAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
        {
          name: 'locale',
          type: 'select',
          defaultValue: 'mk',
          label: 'Language of the diploma / Јазик на дипломата',
          options: [
            { label: 'Македонски', value: 'mk' },
            { label: 'English', value: 'en' },
          ],
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'waiting',
      index: true,
      options: [
        { label: 'Waiting / Чека', value: 'waiting' },
        { label: 'Approved / Одобрена', value: 'approved' },
        { label: 'Not published / Не се објавува', value: 'rejected' },
      ],
      admin: { position: 'sidebar', description: 'Approved = on the page, and the diploma link works. / Одобрена = на страницата.' },
    },
    {
      name: 'medal',
      type: 'select',
      options: MEDALS.map((value) => ({ value, label: `${MEDAL_LABELS[value].en} / ${MEDAL_LABELS[value].mk}` })),
      admin: { position: 'sidebar', description: 'Optional. Shown on the photo and the diploma. / Опционално.' },
    },
    {
      name: 'winnerMonth',
      type: 'date',
      label: 'Build of the month / Градба на месецот',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'monthOnly', displayFormat: 'MMMM yyyy' },
        description: 'Pick the month it won. One winner per month; the latest is at the top of the page. / Еден победник месечно.',
      },
    },
    {
      name: 'diplomaSent',
      type: 'checkbox',
      defaultValue: false,
      label: 'Diploma sent / Дипломата е пратена',
      admin: { position: 'sidebar' },
    },
    { name: 'approvedAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'diplomaToken', type: 'text', unique: true, index: true, admin: { hidden: true } },
    { name: 'note', type: 'textarea', maxLength: 500, label: 'Your note / Белешка', admin: { position: 'sidebar' } },
  ],
}
