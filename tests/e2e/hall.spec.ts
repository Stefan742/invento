import { createHmac } from 'crypto'

import { expect, test, type APIRequestContext } from '@playwright/test'
import sharp from 'sharp'

/**
 * Hall of Fame: a parent sends a build, the owner approves it, the diploma works. Most of this is
 * about what must NOT be visible: the photo before approval, and the parent's contact, ever.
 * Needs the seeded admin (ADMIN_EMAIL / ADMIN_PASSWORD). Cleans up after itself.
 */

test.describe.configure({ mode: 'serial' })

const ip = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
const formToken = () => {
  const ts = String(Date.now() - 10_000 - Math.floor(Math.random() * 60_000))
  return `${ts}.${createHmac('sha256', process.env.PAYLOAD_SECRET || 'dev').update(`order-form:${ts}`).digest('base64url')}`
}

/** A photo with a GPS position inside, like one from a phone. */
const phonePhoto = () =>
  sharp({ create: { width: 900, height: 700, channels: 3, background: '#FF7A00' } })
    .jpeg()
    .withExif({ IFD0: { Make: 'SecretPhone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '41/1 59/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '21/1 25/1 0/1' } })
    .toBuffer()

const CONTACT = '+38970998877'
const fields = (over: Record<string, string> = {}) => ({
  childName: 'Тестко',
  age: '9',
  diplomaTitle: 'mal',
  contactMethod: 'viber',
  contact: CONTACT,
  consent: 'on',
  locale: 'mk',
  formToken: formToken(),
  ...over,
})

async function send(request: APIRequestContext, over: Record<string, string> = {}, photo?: { name: string; mimeType: string; buffer: Buffer } | null) {
  const file = photo === undefined ? { name: 'IMG_2026.jpg', mimeType: 'image/jpeg', buffer: await phonePhoto() } : photo
  return request.post('/api/hall-entry', {
    headers: { 'X-Forwarded-For': ip() },
    multipart: { ...fields(over), ...(file ? { photo: file } : {}) },
  })
}

let auth: Record<string, string> = {}
const made: number[] = []

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  const res = await api.post('/api/users/login', { data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } })
  auth = { Authorization: `JWT ${(await res.json()).token}` }
  await api.dispose()
})

test.afterAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL, extraHTTPHeaders: auth })
  const left = await (await api.get('/api/build-entries?limit=100&depth=0&where[childName][equals]=Тестко')).json()
  for (const id of new Set([...made, ...left.docs.map((d: { id: number }) => d.id)])) await api.delete(`/api/build-entries/${id}`)
  await api.dispose()
})

test('bad submissions are refused', async ({ request }) => {
  const noConsent = await send(request, { consent: '' })
  expect(noConsent.status()).toBe(400)
  expect((await noConsent.json()).fields).toEqual({ consent: 'consent' })
  expect((await (await send(request, {}, null)).json()).fields).toEqual({ photo: 'photo' })
  const fake = await send(request, {}, { name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') })
  expect((await fake.json()).fields).toEqual({ photo: 'photo' })
  expect((await (await send(request, { website: 'spam' })).json()).code).toBe('spam')
  expect((await (await send(request, { formToken: 'forged.token' })).json()).code).toBe('spam')
})

test('from sending to diploma, with nothing private shown on the way', async ({ request, page, playwright, baseURL }) => {
  const anon = await playwright.request.newContext({ baseURL })
  const token = formToken()
  expect((await send(request, { formToken: token })).ok()).toBeTruthy()
  expect((await (await send(request, { formToken: token })).json()).code).toBe('expired') // one token, one entry

  const list = await (await request.get('/api/build-entries?sort=-createdAt&limit=1&where[childName][equals]=Тестко', { headers: auth })).json()
  const entry = list.docs[0]
  made.push(entry.id)
  expect(entry).toMatchObject({ status: 'waiting', contact: CONTACT, consentConfirmed: true, consentSocial: false })
  const photo = entry.photo as { id: number; filename: string; url: string; sizes: { card: { filename: string } } }
  expect(photo.filename).toMatch(/^gradba-[0-9a-f]{24}\.webp$/)
  const photoUrl = `/api/build-photos/file/${photo.filename}`

  // Waiting: nobody but the owner sees anything.
  expect((await anon.get('/api/build-entries')).status()).toBe(403)
  expect([403, 404]).toContain((await anon.get(photoUrl)).status())
  expect((await (await anon.get('/api/build-photos')).json()).docs ?? []).not.toContainEqual(expect.objectContaining({ id: photo.id }))
  for (const sneaky of [photo.filename, photo.sizes.card.filename])
    for (const path of [`build-photos%2F${sneaky}`, `build-photos%5C${sneaky}`, sneaky])
      expect((await anon.get(`/api/media/file/${path}`)).ok(), path).toBeFalsy()
  expect((await anon.get(`/api/diploma/${entry.diplomaToken}`)).status()).toBe(404)
  expect((await anon.get(`/api/diploma/${entry.diplomaToken}/picture`)).status()).toBe(404)
  expect(await (await anon.get('/mk/hall-of-fame')).text()).not.toContain('Тестко')

  // The saved photo has no hidden data.
  const saved = await (await request.get(photoUrl, { headers: auth })).body()
  const meta = await sharp(saved).metadata()
  expect(meta.format).toBe('webp')
  expect(meta.exif).toBeUndefined()

  // Approving needs consent.
  const patch = (data: object, id = entry.id) => request.patch(`/api/build-entries/${id}`, { headers: auth, data })
  expect((await patch({ consentConfirmed: false, status: 'approved' })).status()).toBe(400)
  expect((await patch({ status: 'approved', medal: 'gold' })).ok()).toBeTruthy()

  await page.goto('/mk/hall-of-fame')
  await expect(page.getByText('Тестко, 9 год.').first()).toBeVisible()
  await expect(page.getByText('Златен медал').first()).toBeVisible()
  expect(await page.content()).not.toContain('998877') // the parent's number is nowhere in the page
  expect((await anon.get(photoUrl)).ok()).toBeTruthy()

  // The private page and the PDF.
  const landing = await page.goto(`/mk/diploma/${entry.diplomaToken}`)
  expect(landing?.ok()).toBeTruthy()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('БРАВО, ТЕСТКО!')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const pdf = await anon.get(`/api/diploma/${entry.diplomaToken}`)
  expect(pdf.headers()['content-type']).toBe('application/pdf')
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
  expect((await anon.get(`/api/diploma/${'A'.repeat(32)}`)).status()).toBe(404)
  // The picture to share: shown on the page, and offered as a download where the browser cannot share.
  const share = page.getByRole('region', { name: 'Пофалете се на Instagram или Viber!' })
  await expect(share.getByRole('img')).toBeVisible()
  const picture = await anon.get(`/api/diploma/${entry.diplomaToken}/picture`)
  const shown = await sharp(await picture.body()).metadata()
  expect([picture.headers()['content-type'], shown.width, shown.height]).toEqual(['image/png', 1080, 1920])
  await expect(share.getByRole('link')).toHaveAttribute('download', 'sklopi-diploma.png')

  // Taken down: everything closes again. Deleted: the files are gone.
  expect((await patch({ status: 'rejected' })).ok()).toBeTruthy()
  expect([403, 404]).toContain((await anon.get(photoUrl)).status())
  expect((await anon.get(`/api/diploma/${entry.diplomaToken}`)).status()).toBe(404)
  expect((await anon.get(`/api/diploma/${entry.diplomaToken}/picture`)).status()).toBe(404)
  expect((await request.delete(`/api/build-entries/${entry.id}`, { headers: auth })).ok()).toBeTruthy()
  expect((await request.get(`/api/build-photos/${photo.id}`, { headers: auth })).status()).toBe(404)
  await anon.dispose()
})

test('one Build of the month per month', async ({ request }) => {
  const ids: number[] = []
  for (let i = 0; i < 2; i++) {
    expect((await send(request)).ok()).toBeTruthy()
    const d = await (await request.get('/api/build-entries?sort=-createdAt&limit=1&depth=0', { headers: auth })).json()
    ids.push(d.docs[0].id)
    made.push(d.docs[0].id)
  }
  const patch = (id: number, data: object) => request.patch(`/api/build-entries/${id}`, { headers: auth, data })
  const month = '2001-05-01T12:00:00.000Z' // long past: never clashes with a real winner
  expect((await patch(ids[0], { winnerMonth: month })).status()).toBe(400) // not approved yet
  expect((await patch(ids[0], { status: 'approved', winnerMonth: month })).ok()).toBeTruthy()
  const second = await patch(ids[1], { status: 'approved', winnerMonth: '2001-05-20T12:00:00.000Z' })
  expect(second.status()).toBe(400)
  expect(await second.text()).toContain('already has a winner')
  // Taking the winner down frees the month.
  expect((await patch(ids[0], { status: 'rejected' })).ok()).toBeTruthy()
  expect((await patch(ids[1], { status: 'approved', winnerMonth: month })).ok()).toBeTruthy()
})

test('a parent can fill in the form', async ({ page }) => {
  await page.goto('/mk/hall-of-fame#send')
  const form = page.locator('#send form')
  await form.locator('input[name="photo"]').setInputFiles({ name: 'gradba.jpg', mimeType: 'image/jpeg', buffer: await phonePhoto() })
  await form.getByLabel('Име на детето').fill('Тестко')
  await form.getByLabel('Возраст', { exact: true }).fill('9')
  await form.getByText('Мала инженерка').click()
  await form.getByLabel('Број на Viber').fill('070 998 877')
  await form.getByRole('checkbox').first().check()
  await page.waitForTimeout(3200) // the form refuses instant (bot) submissions
  await form.getByRole('button', { name: 'Испрати' }).click()
  await expect(page.getByRole('heading', { name: 'Ја добивме градбата!' })).toBeVisible({ timeout: 20_000 })
})
