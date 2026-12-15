import type { GlobalConfig } from 'payload'

import { anyone, isAdmin, isAdminField } from '../access'
import { revalidateGlobal } from '../hooks/revalidate'
import { MESSAGE_STAGES, PLACEHOLDERS, STAGE_LABELS } from '../lib/confirm'
import { DEFAULT_DIPLOMA_MESSAGE, DIPLOMA_PLACEHOLDERS } from '../lib/hall'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: {
    group: 'Settings',
    description:
      'Contact details, the pause-orders switch, order rules and defaults. / Контакт, пауза на нарачки, правила.',
  },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal('site-settings')] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Orders',
          description:
            'Turn orders off in one click when you are at capacity. Kit pages stay visible. / Исклучете нарачки со еден клик.',
          fields: [
            {
              name: 'ordersOpen',
              type: 'checkbox',
              defaultValue: true,
              label: 'Orders are open / Примаме нарачки',
            },
            {
              name: 'ordersClosedMessage',
              type: 'textarea',
              localized: true,
              admin: {
                description:
                  'Shown instead of the order button while orders are paused. / Се прикажува додека нарачките се паузирани.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'maxQuantityPerLine',
                  type: 'number',
                  defaultValue: 5,
                  min: 1,
                  max: 50,
                  admin: { width: '50%', description: 'Max pieces of one kit per order.' },
                },
                {
                  name: 'shippingFlatFee',
                  type: 'number',
                  min: 0,
                  admin: {
                    width: '50%',
                    description:
                      'Delivery price in MKD, added to every order. Leave EMPTY until you know it: customers then see the box price “+ delivery”, and you can type the price into each order. 0 = free. / Цена за достава за секоја нарачка. ПРАЗНО додека не ја знаете: купувачот гледа „+ достава“. 0 = бесплатна.',
                  },
                },
              ],
            },
            {
              name: 'shippingNote',
              type: 'text',
              localized: true,
              admin: {
                description:
                  'Optional. Shown under the total while the delivery price is empty. Empty = a standard sentence. / Опционално: под вкупниот износ додека нема цена за достава.',
              },
            },
            {
              name: 'orderSuccessNote',
              type: 'textarea',
              localized: true,
              admin: {
                description:
                  'Optional extra text on the “order sent” page. The page already says you will write when you accept the order. / Опционален дополнителен текст по нарачката.',
              },
            },
            {
              name: 'orderMessages',
              type: 'group',
              label: 'Order messages / Пораки за нарачката',
              admin: {
                description: `What the send button in an order copies for the customer, per stage. Switch the language at the top for the English version. Placeholders, filled in automatically: ${PLACEHOLDERS}. Empty = no message for that stage. / Пораките што се копираат за купувачот, по фаза. Замени: ${PLACEHOLDERS}.`,
              },
              fields: MESSAGE_STAGES.map((stage) => ({
                name: stage,
                type: 'textarea' as const,
                localized: true,
                label: STAGE_LABELS[stage],
                admin: { rows: 4 },
              })),
            },
          ],
        },
        {
          label: 'Hall of Fame',
          fields: [
            {
              name: 'hallOpen',
              type: 'checkbox',
              defaultValue: true,
              label: 'Families can send builds / Примаме градби',
              admin: { description: 'Untick to hide the form; the page stays. / Исклучете за да се скрие формата.' },
            },
            {
              name: 'diplomaMessage',
              type: 'textarea',
              localized: true,
              label: 'Diploma message / Порака со дипломата',
              admin: {
                rows: 5,
                placeholder: DEFAULT_DIPLOMA_MESSAGE.mk,
                description: `What “Send diploma on Viber” copies. Placeholders: ${DIPLOMA_PLACEHOLDERS}. Empty = the standard text. / Пораката што се копира. Празно = стандарден текст.`,
              },
            },
          ],
        },
        {
          label: 'Contact',
          description:
            'Buttons for Viber, Instagram and email appear only once these are filled in. / Копчињата се појавуваат кога ќе се пополнат.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'viberNumber',
                  type: 'text',
                  admin: {
                    width: '50%',
                    description: 'International format, e.g. +38970123456.',
                  },
                  validate: (v: string | null | undefined) =>
                    !v || /^\+?[0-9 ]{8,16}$/.test(v) ? true : 'Use digits, e.g. +38970123456',
                },
                {
                  name: 'phoneDisplay',
                  type: 'text',
                  admin: { width: '50%', description: 'How the phone is shown, e.g. 070 123 456.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', admin: { width: '50%' } },
                {
                  name: 'city',
                  type: 'text',
                  localized: true,
                  admin: { width: '50%', description: 'e.g. Скопје / Skopje' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'instagramHandle',
                  type: 'text',
                  admin: { width: '50%', description: 'Without the @, e.g. sklopi.mk' },
                },
                { name: 'instagramUrl', type: 'text', admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: 'Announcement',
          fields: [
            {
              name: 'announcementBar',
              type: 'group',
              fields: [
                { name: 'enabled', type: 'checkbox', defaultValue: false },
                { name: 'text', type: 'text', localized: true, maxLength: 140 },
                {
                  name: 'link',
                  type: 'text',
                  admin: { description: 'Optional, e.g. /kits or a full URL.' },
                },
              ],
            },
          ],
        },
        {
          label: 'SEO defaults',
          fields: [
            { name: 'siteName', type: 'text', defaultValue: 'SKLOPI', access: { update: isAdminField } },
            { name: 'siteDescription', type: 'textarea', localized: true, maxLength: 200 },
            { name: 'defaultOgImage', type: 'upload', relationTo: 'media' },
          ],
        },
      ],
    },
  ],
}
