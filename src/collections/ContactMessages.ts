import type { CollectionConfig } from 'payload'

import { adminOnly } from '../access'

/**
 * Messages from the website's contact form. Saved FIRST, then emailed when email is set up,
 * so a message is never lost if email is missing or fails. Created only by the validated
 * server route (/api/contact); the public API can neither read nor write them.
 */
export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: 'Message', plural: 'Messages' },
  admin: {
    group: 'Shop',
    useAsTitle: 'name',
    defaultColumns: ['name', 'contact', 'status', 'createdAt'],
    listSearchableFields: ['name', 'contact', 'message'],
    description:
      'Messages from the contact form. Reply on Viber, by phone or email, then mark them answered. / Пораки од формата за контакт. Одговорете, па означете „Одговорено“.',
  },
  defaultSort: '-createdAt',
  access: adminOnly,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 120, admin: { readOnly: true, width: '50%' }, label: 'Name / Име' },
        {
          name: 'contact',
          type: 'text',
          required: true,
          maxLength: 160,
          admin: { readOnly: true, width: '50%', description: 'Phone, Viber or email they gave. / Телефон, Viber или е-пошта.' },
          label: 'Contact / Контакт',
        },
      ],
    },
    { name: 'message', type: 'textarea', required: true, maxLength: 2000, admin: { readOnly: true }, label: 'Message / Порака' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      required: true,
      index: true,
      options: [
        { label: 'New / Нова', value: 'new' },
        { label: 'Answered / Одговорено', value: 'answered' },
      ],
      admin: { position: 'sidebar' },
      label: 'Status / Статус',
    },
    {
      name: 'locale',
      type: 'select',
      options: [
        { label: 'Македонски', value: 'mk' },
        { label: 'English', value: 'en' },
      ],
      defaultValue: 'mk',
      admin: { position: 'sidebar', readOnly: true },
      label: 'Site language / Јазик',
    },
  ],
}
