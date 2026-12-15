import { expect, test, type APIRequestContext } from '@playwright/test'

/**
 * M3 order flow (docs/06). Creates its own test kits through the admin API and removes them after.
 * Requires ADMIN_EMAIL / ADMIN_PASSWORD (from .env) and a seeded database.
 */
test.describe.configure({ mode: 'serial' })

const fakeIp = () => `10.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}`
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
// A fresh Macedonian mobile number per order: the server limits orders per phone number.
const fakePhone = () => `07${(Math.random() * 9) | 0} ${String((Math.random() * 1e6) | 0).padStart(6, '0').replace(/(\d{3})(\d{3})/, '$1 $2')}`
const e164 = (phone: string) => `+389${phone.replace(/\D/g, '').slice(1)}`

let jwt = ''
const auth = () => ({ Authorization: `JWT ${jwt}` })
const kits: Record<string, number> = {}

async function createKit(request: APIRequestContext, slug: string, data: Record<string, unknown>, onlyMacedonian = false) {
  const existing = await request.get(`/api/kits?where[slug][equals]=${slug}&draft=true`, { headers: auth() })
  for (const d of (await existing.json()).docs ?? []) await request.delete(`/api/kits/${d.id}`, { headers: auth() })
  const res = await request.post('/api/kits?locale=mk', {
    headers: auth(),
    data: { slug, title: `E2E ${slug}`, _status: 'published', isPlaceholder: false, ...data },
  })
  expect(res.ok(), await res.text()).toBeTruthy()
  const id = (await res.json()).doc.id as number
  if (!onlyMacedonian) await request.patch(`/api/kits/${id}?locale=en`, { headers: auth(), data: { title: `E2E ${slug} EN`, _status: 'published' } })
  kits[slug] = id
  return id
}

async function setOrdersOpen(request: APIRequestContext, open: boolean) {
  const res = await request.post('/api/globals/site-settings', { headers: auth(), data: { ordersOpen: open } })
  expect(res.ok(), await res.text()).toBeTruthy()
}

/** A signed form token, read from the server-rendered order page (as a browser would get it). */
async function formToken(request: APIRequestContext, path = '/mk/order') {
  const html = await (await request.get(path)).text()
  const m = html.match(/formToken\\?":\\?"(\d+\.[A-Za-z0-9_-]+)/)
  expect(m, 'form token in page').not.toBeNull()
  return m![1]
}

const customer = {
  customerName: 'E2E Тест',
  phone: '070 123 456',
  city: 'Скопје',
  address: 'E2E улица 1',
  notes: '',
  preferredContact: 'viber',
  privacyConsent: true,
  locale: 'mk',
}

async function postOrder(request: APIRequestContext, body: Record<string, unknown>, ip = fakeIp()) {
  return request.post('/api/order', { data: { ...customer, phone: fakePhone(), ...body }, headers: { 'x-forwarded-for': ip } })
}

test.beforeAll(async ({ request }) => {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  expect(email && password, 'ADMIN_EMAIL / ADMIN_PASSWORD must be set').toBeTruthy()
  const res = await request.post('/api/users/login', { data: { email, password } })
  expect(res.ok()).toBeTruthy()
  jwt = (await res.json()).token
  await setOrdersOpen(request, true)
  await createKit(request, 'e2e-free', { priceMKD: 1200 }) // no stock tracking
  await createKit(request, 'e2e-last-one', { priceMKD: 800, stockTotal: 5, stockRemaining: 1 })
  await createKit(request, 'e2e-sold-out', { priceMKD: 800, stockTotal: 5, stockRemaining: 0 })
})

test.afterAll(async ({ request }) => {
  await setOrdersOpen(request, true)
  const orders = await request.get('/api/orders?where[customerName][like]=E2E&limit=200', { headers: auth() })
  for (const o of (await orders.json()).docs ?? []) await request.delete(`/api/orders/${o.id}`, { headers: auth() })
  for (const id of Object.values(kits)) await request.delete(`/api/kits/${id}`, { headers: auth() })
})

for (const locale of ['mk', 'en'] as const) {
  test(`happy path order in ${locale}`, async ({ page, request }) => {
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': fakeIp() })
    await page.goto(`/${locale}/kits/e2e-free`)
    await page.getByRole('button', { name: locale === 'mk' ? 'Повеќе' : 'More' }).click()
    await page.getByRole('button', { name: locale === 'mk' ? 'Додај во кошничка' : 'Add to cart' }).first().click()
    const drawer = page.getByRole('dialog', { name: locale === 'mk' ? 'КОШНИЧКА' : 'CART' })
    await expect(drawer).toBeVisible()
    await expect(drawer.locator('[data-cart-line="e2e-free"]')).toContainText('2')
    await drawer.getByRole('link', { name: locale === 'mk' ? /Продолжи кон нарачка/ : /Continue to order/ }).click()

    await expect(page).toHaveURL(new RegExp(`/${locale}/order$`))
    const L = locale === 'mk'
    const phone = fakePhone()
    await page.getByLabel(L ? 'Име и презиме' : 'Full name').fill(`E2E ${locale}`)
    await page.getByLabel(L ? 'Телефон' : 'Phone').fill(phone)
    await page.getByLabel(L ? /^Град/ : /^City/).fill('Скопје')
    await page.getByLabel(L ? 'Адреса за достава' : 'Delivery address').fill('E2E 1')
    // Step 2 gets its tick; step 3 is Viber by default, and the English customer picks Instagram.
    await expect(page.locator('[data-step-done]')).toHaveCount(3)
    await expect(page.locator('[data-step-done]').nth(1)).toHaveAttribute('data-step-done', 'true')
    if (!L) {
      await page.getByText('Instagram', { exact: true }).first().click()
      await expect(page.locator('[data-step-done]').nth(2)).toHaveAttribute('data-step-done', 'false')
      await page.getByLabel('Your Instagram username').fill('@E2E.Parent')
    }
    await expect(page.locator('[data-step-done="true"]')).toHaveCount(3)
    await page.getByRole('checkbox').check()
    await wait(3200) // the server rejects forms submitted faster than a person could
    await page.getByRole('button', { name: L ? 'Испрати нарачка' : 'Send order' }).click()

    await expect(page).toHaveURL(new RegExp(`/${locale}/order/[A-Za-z0-9_-]{20,}$`))
    const ref = await page.locator('[data-order-ref]').innerText()
    expect(ref).toMatch(/^SKL-\d{4,}$/)
    await expect(page.locator('[data-order-lead]')).toHaveText(
      L
        ? 'Ќе ви пишеме на Viber кога ќе ја прифатиме. Не мора ништо друго да правите.'
        : "We'll write to you on Instagram when we accept it. There's nothing else you need to do.",
    )
    // No personal data on the success page.
    await expect(page.locator('main')).not.toContainText(/e2e\.parent/i)
    await expect(page.locator('main')).not.toContainText(phone)
    await expect(page.locator('main')).not.toContainText('E2E 1')
    // Cart is cleared.
    await expect(page.locator('[data-cart-button]')).toHaveAccessibleName(/(Празна кошничка|Empty cart)/)

    const stored = await request.get(`/api/orders?where[ref][equals]=${ref}`, { headers: auth() })
    const doc = (await stored.json()).docs[0]
    expect(doc.locale).toBe(locale)
    expect(doc.items[0].quantity).toBe(2)
    expect(doc.items[0].priceSnapshot).toBe(1200)
    expect(doc.subtotal).toBe(2400)
    expect(doc.phone).toBe(e164(phone))
    expect(doc.preferredContact).toBe(L ? 'viber' : 'instagram')
    expect(doc.instagram ?? null).toBe(L ? null : 'e2e.parent')

    // The owner learns the delivery price later, types it into the order and accepts it.
    const patch = async (data: object) =>
      (await (await request.patch(`/api/orders/${doc.id}?depth=0`, { headers: auth(), data })).json()).doc
    expect((await patch({ shippingFee: 150, status: 'confirmed' })).total).toBe(2550)
    expect((await patch({ shippingFee: null })).total).toBeNull()
    await page.reload()
    await expect(page.locator('[data-order-lead]')).toHaveText(L ? 'Нарачката е прифатена и ја подготвуваме.' : "Your order is accepted and we're preparing it.")
    await expect(page.locator('[aria-current="step"]')).toHaveAttribute('data-stage', 'confirmed')

    // Through the link in the owner's message, the page follows the status.
    await patch({ status: 'shipped' })
    await page.reload()
    await expect(page.locator('[aria-current="step"]')).toContainText(L ? 'На пат кон вас' : 'On its way to you')
    await expect(page.locator('main')).not.toContainText(phone)
  })
}

test('sold-out kit cannot be added or ordered', async ({ page, request }) => {
  await page.goto('/mk/kits/e2e-sold-out')
  await expect(page.locator('[data-order-blocked]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Додај во кошничка', exact: true })).toHaveCount(0)

  const token = await formToken(request)
  await wait(3200)
  const res = await postOrder(request, { formToken: token, items: [{ kitId: kits['e2e-sold-out'], quantity: 1 }] })
  expect(res.status()).toBe(409)
  expect(await res.json()).toMatchObject({ code: 'stock', kits: ['E2E e2e-sold-out'] })
})

test('a kit named only in Macedonian can be ordered in English, and cancelled', async ({ request }) => {
  const token = await formToken(request)
  const id = await createKit(request, 'e2e-mk-only', { priceMKD: 700, stockTotal: 5, stockRemaining: 5 }, true)
  await wait(3200)
  const res = await postOrder(request, { formToken: token, locale: 'en', items: [{ kitId: id, quantity: 2 }] })
  expect(res.status(), await res.text()).toBe(201)
  const stock = async () => (await (await request.get(`/api/kits/${id}?depth=0`, { headers: auth() })).json()).stockRemaining
  expect(await stock()).toBe(3)
  const { ref } = await res.json()
  const order = (await (await request.get(`/api/orders?where[ref][equals]=${ref}&depth=0`, { headers: auth() })).json()).docs[0]
  expect(order.items[0].titleSnapshot).toBe('E2E e2e-mk-only')
  const cancelled = await request.patch(`/api/orders/${order.id}?locale=en`, { headers: auth(), data: { status: 'cancelled' } })
  expect(cancelled.ok(), await cancelled.text()).toBeTruthy()
  expect(await stock()).toBe(5)
})

test('a kit without a price shows as coming soon and cannot be ordered', async ({ page, request }) => {
  const token = await formToken(request)
  const id = await createKit(request, 'e2e-no-price', {})
  await page.goto('/mk/kits')
  await expect(page.locator('article', { has: page.getByRole('link', { name: 'E2E e2e-no-price' }) })).toHaveAttribute('data-kit-state', 'coming_soon')
  await wait(3200)
  const res = await postOrder(request, { formToken: token, items: [{ kitId: id, quantity: 1 }] })
  expect(res.status()).toBe(409)
  expect((await res.json()).code).toBe('unavailable')
})

test('a coming-soon kit shows a countdown and opens by itself at its release date', async ({ page, request }) => {
  await page.goto('/mk/kits') // so the page is compiled before the clock starts
  const token = await formToken(request)
  const second = await formToken(request, '/en/order')
  const id = await createKit(request, 'e2e-soon', { priceMKD: 900, comingSoon: true, releaseDate: new Date(Date.now() + 14_000).toISOString() })

  await page.goto('/mk/kits')
  const card = page.locator('article', { has: page.getByRole('link', { name: 'E2E e2e-soon' }) })
  await expect(card).toHaveAttribute('data-kit-state', 'coming_soon')
  await expect(card.getByText('Наскоро', { exact: true })).toBeVisible()
  await expect(card.getByText(/^Излегува: /)).toBeVisible()
  await expect(card.locator('[data-countdown]')).toContainText(/00\s*дена\s*00\s*часа/)
  await expect(card.getByRole('button', { name: /Додај во кошничка/ })).toHaveCount(0)
  await wait(3200)
  const early = await postOrder(request, { formToken: token, items: [{ kitId: id, quantity: 1 }] })
  expect(early.status()).toBe(409)
  expect(await early.json()).toMatchObject({ code: 'unavailable' })

  // Nobody reloads the page and nobody touches the admin.
  await expect(card).toHaveAttribute('data-kit-state', 'available', { timeout: 30_000 })
  await expect(card.getByRole('button', { name: /Додај во кошничка/ })).toBeVisible()
  expect((await postOrder(request, { formToken: second, items: [{ kitId: id, quantity: 1 }] })).ok()).toBeTruthy()
})

test('concurrent orders cannot oversell the last piece', async ({ request }) => {
  const [t1, t2] = [await formToken(request), await formToken(request)]
  await wait(3200)
  const body = (token: string) => ({ formToken: token, items: [{ kitId: kits['e2e-last-one'], quantity: 1 }] })
  const results = await Promise.all([postOrder(request, body(t1)), postOrder(request, body(t2))])
  expect(results.map((r) => r.status()).sort()).toEqual([201, 409])

  const kit = await request.get(`/api/kits/${kits['e2e-last-one']}`, { headers: auth() })
  expect((await kit.json()).stockRemaining).toBe(0)
})

test('honeypot submissions are rejected', async ({ request }) => {
  const token = await formToken(request)
  await wait(3200)
  const res = await postOrder(request, { formToken: token, website: 'http://spam.example', items: [{ kitId: kits['e2e-free'], quantity: 1 }] })
  expect(res.status()).toBe(400)
  expect((await res.json()).code).toBe('spam')
})

test('instant submissions and forged tokens are rejected', async ({ request }) => {
  const fast = await postOrder(request, { formToken: await formToken(request), items: [{ kitId: kits['e2e-free'], quantity: 1 }] })
  expect((await fast.json()).code).toBe('spam')
  const forged = await postOrder(request, { formToken: `${Date.now() - 10_000}.forged`, items: [{ kitId: kits['e2e-free'], quantity: 1 }] })
  expect((await forged.json()).code).toBe('spam')
})

test('invalid input is rejected server-side with field codes', async ({ request }) => {
  const token = await formToken(request)
  await wait(3200)
  const res = await postOrder(request, { formToken: token, phone: 'nope', privacyConsent: false, items: [{ kitId: kits['e2e-free'], quantity: 99 }] })
  expect(res.status()).toBe(400)
  const body = await res.json()
  expect(body.code).toBe('validation')
  expect(body.fields).toMatchObject({ phone: 'phone', privacyConsent: 'consent' })
})

test('rate limit: the 6th request from one IP within 10 minutes is refused', async ({ request }) => {
  const ip = fakeIp()
  const statuses: number[] = []
  for (let i = 0; i < 6; i++) statuses.push((await postOrder(request, { items: [] }, ip)).status())
  expect(statuses.slice(0, 5).every((s) => s !== 429)).toBeTruthy()
  expect(statuses[5]).toBe(429)
})

test('a form token places one order only (no replay)', async ({ request }) => {
  const token = await formToken(request)
  await wait(3200)
  const body = { formToken: token, items: [{ kitId: kits['e2e-free'], quantity: 1 }] }
  expect((await postOrder(request, body)).status()).toBe(201)
  const replay = await postOrder(request, body)
  expect(replay.status()).toBe(400)
  expect((await replay.json()).code).toBe('expired')
})

test('one phone number cannot place more than 3 orders an hour', async ({ request }) => {
  const phone = fakePhone()
  const tokens = await Promise.all([0, 1, 2, 3].map(() => formToken(request)))
  await wait(3200)
  const statuses: number[] = []
  for (const t of tokens) statuses.push((await postOrder(request, { formToken: t, phone, items: [{ kitId: kits['e2e-free'], quantity: 1 }] })).status())
  expect(statuses).toEqual([201, 201, 201, 429])
})

test('a spoofed X-Forwarded-For does not reset the per-IP limit behind one proxy', async ({ request }) => {
  // Behind one proxy the real address is the LAST entry; the visitor controls the ones before it.
  const real = fakeIp()
  const statuses: number[] = []
  for (let i = 0; i < 6; i++) statuses.push((await postOrder(request, { items: [] }, `${fakeIp()}, ${real}`)).status())
  expect(statuses[5]).toBe(429)
})

test('paused orders: form replaced, server refuses, kit pages stay visible', async ({ page, request }) => {
  const token = await formToken(request)
  await setOrdersOpen(request, false)
  try {
    await page.goto('/mk/order')
    await expect(page.locator('[data-orders-paused]')).toBeVisible()
    await page.goto('/mk/kits/e2e-free')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('E2E')
    await expect(page.locator('[data-order-blocked]')).toBeVisible()

    await wait(3200)
    const res = await postOrder(request, { formToken: token, items: [{ kitId: kits['e2e-free'], quantity: 1 }] })
    expect(res.status()).toBe(403)
    expect((await res.json()).code).toBe('paused')
  } finally {
    await setOrdersOpen(request, true)
  }
})

test('the public API still cannot read orders', async ({ request }) => {
  expect((await request.get('/api/orders')).status()).toBe(403)
  expect((await request.get('/api/orders/export.csv')).status()).toBe(403)
})

test('order and success pages pass axe (WCAG 2.2 AA, no serious issues)', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  const scan = async () => {
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    return r.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)
  }
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': fakeIp() })
  await page.goto('/mk/kits/e2e-free')
  await page.getByRole('button', { name: 'Додај во кошничка', exact: true }).click()
  expect(await scan(), 'cart drawer').toEqual([])
  await page.getByRole('link', { name: /Продолжи кон нарачка/ }).click()
  await expect(page).toHaveURL(/\/mk\/order$/)
  expect(await scan(), 'order page').toEqual([])
  await page.getByLabel('Име и презиме').fill('E2E axe')
  await page.getByLabel('Телефон').fill(fakePhone())
  await page.getByLabel(/^Град/).fill('Скопје')
  await page.getByLabel('Адреса за достава').fill('E2E 1')
  await page.getByRole('checkbox').check()
  await wait(3200)
  await page.getByRole('button', { name: 'Испрати нарачка' }).click()
  await expect(page).toHaveURL(/\/mk\/order\/[A-Za-z0-9_-]{20,}$/)
  expect(await scan(), 'success page').toEqual([])
})

test('client validation shows translated errors without sending', async ({ page }) => {
  await page.goto('/mk/kits/e2e-free')
  await page.getByRole('button', { name: 'Додај во кошничка', exact: true }).click()
  await page.getByRole('link', { name: /Продолжи кон нарачка/ }).click()
  await page.getByRole('button', { name: 'Испрати нарачка' }).click()
  await expect(page.getByText('Ова поле е задолжително.').first()).toBeVisible()
  await expect(page.getByText('Потребна е вашата согласност.')).toBeVisible()
  await expect(page).toHaveURL(/\/mk\/order$/)
})

test('contact form rejects honeypot and instant submissions', async ({ request }) => {
  const token = await formToken(request, '/mk/contact')
  const base = { name: 'E2E', contact: '070 123 456', message: 'Hello from the test' }
  const fast = await request.post('/api/contact', { data: { ...base, formToken: token }, headers: { 'x-forwarded-for': fakeIp() } })
  expect((await fast.json()).code).toBe('spam')
  await wait(3200)
  const bot = await request.post('/api/contact', { data: { ...base, formToken: token, website: 'x' }, headers: { 'x-forwarded-for': fakeIp() } })
  expect((await bot.json()).code).toBe('spam')
})

test('contact messages are saved in the admin even without email set up', async ({ request }) => {
  const token = await formToken(request, '/mk/contact')
  await wait(3200)
  const message = `E2E message ${Date.now()}`
  const res = await request.post('/api/contact', {
    data: { name: 'E2E Contact', contact: '070 123 456', message, formToken: token, locale: 'mk' },
    headers: { 'x-forwarded-for': fakeIp() },
  })
  expect(res.status(), await res.text()).toBe(200)
  // the same form cannot send twice
  const again = await request.post('/api/contact', {
    data: { name: 'E2E Contact', contact: '070 123 456', message, formToken: token },
    headers: { 'x-forwarded-for': fakeIp() },
  })
  expect((await again.json()).code).toBe('expired')

  const stored = await request.get(`/api/contact-messages?where[message][equals]=${encodeURIComponent(message)}`, { headers: auth() })
  const docs = (await stored.json()).docs
  expect(docs).toHaveLength(1)
  expect(docs[0]).toMatchObject({ name: 'E2E Contact', status: 'new', locale: 'mk' })
  for (const d of docs) await request.delete(`/api/contact-messages/${d.id}`, { headers: auth() })
  // and the public cannot read them
  expect((await request.get('/api/contact-messages')).status()).toBe(403)
})

test('a kit cannot be published without a Macedonian name', async ({ request }) => {
  const old = await request.get('/api/kits?where[slug][equals]=e2e-english-only&draft=true', { headers: auth() })
  for (const d of (await old.json()).docs ?? []) await request.delete(`/api/kits/${d.id}`, { headers: auth() })
  const res = await request.post('/api/kits?locale=en', {
    headers: auth(),
    data: { slug: 'e2e-english-only', title: 'English only', _status: 'published', isPlaceholder: false },
  })
  expect(res.status()).toBe(400)
  expect(await res.text()).toContain('Macedonian')
  // as a draft it is fine; publishing it later in English is still refused
  const draft = await request.post('/api/kits?locale=en&draft=true', {
    headers: auth(),
    data: { slug: 'e2e-english-only', title: 'English only', _status: 'draft', isPlaceholder: false },
  })
  expect(draft.ok(), await draft.text()).toBeTruthy()
  const id = (await draft.json()).doc.id as number
  kits['e2e-english-only'] = id
  const publish = await request.patch(`/api/kits/${id}?locale=en`, { headers: auth(), data: { _status: 'published' } })
  expect(publish.status()).toBe(400)
  // once the Macedonian name is there, it publishes
  const mk = await request.patch(`/api/kits/${id}?locale=mk`, { headers: auth(), data: { title: 'Само англиски', _status: 'published' } })
  expect(mk.ok(), await mk.text()).toBeTruthy()
  // an English edit must never land in the Macedonian fields
  const en = await request.patch(`/api/kits/${id}?locale=en`, { headers: auth(), data: { title: 'English edit', _status: 'published' } })
  expect(en.ok(), await en.text()).toBeTruthy()
  const both = await (await request.get(`/api/kits/${id}?locale=all&depth=0`, { headers: auth() })).json()
  expect(both.title).toEqual({ mk: 'Само англиски', en: 'English edit' })
})
