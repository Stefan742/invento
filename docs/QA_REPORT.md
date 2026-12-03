# QA report · INVENTO website

**Date:** 3 December 2026 · **Build:** `617fd19` (master) · **Tested on:** a production build (`pnpm build && pnpm start`) on this computer with the local database.

**Verdict:** the site is solid. The order flow, security, accessibility and both languages work.

Fix these 4 things before launch:
1. Order spam protection can be bypassed.
2. Contact messages can be lost.
3. A kit can be published without a Macedonian name.
4. The first-visit intro takes too long on phones.

The rest is polish.

---

## What was tested

| Area | How | Result |
|---|---|---|
| Code quality | `pnpm lint`, `pnpm typecheck` | ✅ clean |
| Unit tests | `pnpm test` | ✅ 68 / 68 |
| Production build | `pnpm build` | ✅ |
| End-to-end tests | Playwright, 100 tests, against the production build | ⚠️ 93 pass, 7 fail, all from one data problem (issue 3) |
| Every page, both languages | Crawler: status codes, links, titles, descriptions, canonical, hreflang, `<h1>` count, image `alt` | ✅ no broken links, correct 404s. ⚠️ See issues 5 and 6 |
| Accessibility | axe (WCAG 2.1 AA) on 11 pages × 2 languages × desktop and phone | ✅ the only violations come from issue 3 |
| Keyboard | Tab through the home page | ✅ logical order, visible focus on every element, skip link first |
| Reduced motion / no JavaScript | Headless browser with `prefers-reduced-motion` and with JavaScript turned off | ✅ no intro, all text visible, kits listed |
| Phone layout | 375 px, all main pages | ✅ no sideways scrolling. ⚠️ See issue 7 |
| Cart | Add, +/−, max 5 per kit, Escape, focus return, stale cart | ✅. Minor notes in issue 13 |
| Order form | Empty submit, server validation, a real test order | ✅ order `INV-0006` created, thank-you page shows no personal data, cart emptied |
| Security | Anonymous access to `/api/orders`, `/api/users`, CSV export, admin data, user sign-up; security headers; rate limit | ✅ private data is locked (403). ⚠️ See issue 1 |
| Speed | Headless Chrome, desktop and a phone with 4× slower CPU | ✅ fast once loaded. ⚠️ See issue 4 |

---

## Must fix before launch

### 1. The order spam protection can be bypassed (security)
**What:** a script can send unlimited fake orders. Each fake order lowers the stock, so a small batch can be shown as "sold out" in minutes, and the admin fills up with junk.

**Why:**
- The rate limit (5 orders per 10 minutes) identifies the visitor by the first address in the `X-Forwarded-For` header. The visitor's own browser or script sets that address, so it can be anything.
- The signed form token can be reused as many times as you like for 6 hours.

**Proof:** 7 requests from one computer with made-up addresses all got past the limit; with the real address, the 5th was blocked. The project's own e2e tests use the same trick (`tests/e2e/orders.spec.ts`).

**Fix:**
- Take the client IP from the address the hosting proxy adds, not the one the visitor sends. That's usually the last entry, or the host's own header; check it once the host is chosen.
- Make each form token single-use.
- Add a limit per phone number.
- Turn on Cloudflare Turnstile (free).

`DECISIONS.md` already marks the IP part to "verify on the chosen host".

### 2. Contact form messages can be lost
**What:** messages from the contact form are only emailed, never saved. Today no recipient is set, so every visitor who sends a message gets an error. If the site goes live without an email provider, messages are "sent" to the server log: the visitor sees "sent", and you never get it.

**Fix:**
- Save contact messages in the admin, like orders, so nothing is lost.
- Hide the form, or show only the Viber/Instagram buttons, until email is set up.
- Make order notifications fall back to the Site settings email, like the contact form does. Today they only use `ORDER_NOTIFY_EMAIL`, so you may get no order emails at all.

### 3. A kit can be published without a Macedonian name (happening now)
**What:** the kit "Test kutija" was created in the admin today with only the **English** fields filled in. On the Macedonian site it has a blank title, a blank heading, a blank link and a blank browser-tab title, and the order summary would call it "#112".

It also causes all 7 failing e2e tests and the only accessibility violations (a link with no name).

**Fix (code):**
- Don't allow publishing a kit until the Macedonian name and short description are filled in.
- Let the Macedonian site fall back to the English text instead of showing nothing.

**Fix (you):** delete the test kit, or fill in its Macedonian fields.

### 4. The first-visit intro is too long, especially on phones
**What:** time until the page can be used on a **first visit** (the Skip button is there all along):

| | Intro shown | No intro |
|---|---|---|
| Desktop | 6.9 s | 0.5 s |
| Mid-range phone (4× slower CPU) | **≈ 12 s** | 2.2 s |

Visitors coming from an Instagram link always get the first-visit intro.

**Why:**
- The counter's progress moves a fixed amount per animation frame instead of per second, so slower phones take longer (`Preloader.tsx`, `shown += (target - shown) * 0.12`).
- About 2.5 s of closing animation follows once it reaches 100%.

**Fix:**
- Make the progress time-based.
- Cap the whole intro at about 3 s.
- Shorten the closing animation.

---

## Should fix

### 5. Browser-tab titles lose "· INVENTO"
Every inner page title is just "Кутии", "Контакт", "Мини катапулта"…, not "Кутии · INVENTO". The layout sets the template `%s · INVENTO` and then replaces it with a plain title (`src/app/(frontend)/[locale]/layout.tsx`, the `...buildMetadata(...)` spread). This matters for Google results and browser tabs.

### 6. No preview image when sharing most pages
`og:image` is missing on 13 of 17 page types: Boxes, Gallery, FAQ, Contact, About and the 4 policy pages, in both languages. A link shared on Viber, Facebook or Instagram shows no picture. Each page sets its own `openGraph` without an image, and that replaces the site-wide one. Only the home page and kit pages have it.

### 7. The floating "ПОРАЧАЈ" (Order) sticker covers content on phones
- On the home page it covers the "Made in Macedonia" sticker.
- On kit pages it covers the stock bar.
- On the order page it covers form fields, and it's pointless there because it opens the cart you're already looking at.

**Fix:** hide it on the order page, and add bottom space (or hide it while the page's own "Add to cart" button is on screen).

### 8. The error for an empty name field is misleading
An empty "Name" field says "Внесете малку подолг текст" (enter a slightly longer text) instead of "Ова поле е задолжително" (this field is required).

### 9. "Contact me by email" is accepted with no email address
The server accepts `preferredContact: email` with an empty email. Require an email address when email is chosen.

---

## Nice to have

10. The 404 page's browser-tab title is the home page title. It should say "Page not found".
11. About, Shipping, Returns, Privacy and Terms have no meta description.
12. The product structured data (JSON-LD) uses a relative image URL. Google expects a full URL.
13. Cart:
    - A kit that no longer exists shows as "#999".
    - Quantities above the maximum from an old cart aren't reduced (the server still rejects them).
    - The cart badge counts kits that can't be ordered.
14. Phone hero: the small floating icons (gear, bulb, rocket) overlap the word "ГРАДИ."
15. Admin data: 3 of 4 kits are marked "Најпопуларна" (Most popular), so the badge means nothing.
16. If `RESEND_API_KEY` is set but `EMAIL_FROM_ADDRESS` is forgotten, emails are sent from `orders@example.com` and will fail. Check this at startup.

---

## Not covered (needs a real device or the live host)
- Real iPhone Safari and Android Chrome; Firefox.
- Email delivery: no email provider yet.
- HTTPS, the HSTS header, the real client IP behind the host's proxy, and caching. Re-test after deploy.
- Load testing.
- Proofreading of the Macedonian text by a native speaker.
- The admin, beyond spot checks.

## Side effects of this test
- One test order, **INV-0006** ("QA Тест", Машина со запчаници × 1), is in the **local** database. The kit used has no stock count, so stock is unchanged. The e2e suite also creates its own test orders, as before.
- Nothing was changed on the live internet, and no code was changed.

---

## Fixes (same day)

Everything above was fixed, except item 15 (kit data: tick "featured" on one kit only, now in `OWNER_TODO.md`).

| # | Fix | Checked |
|---|---|---|
| 1 | The rate limit reads the IP the hosting proxy adds (`CLIENT_IP_HEADER` / `TRUSTED_PROXY_HOPS`, set at deploy). Each form token places one order. At most 3 orders per phone number per hour. | Unit and e2e tests: a spoofed address no longer resets the limit; a replayed form gets "refresh the page"; the 4th order from one phone is refused |
| 2 | Contact messages are saved in **Admin → Shop → Messages** before any email. Order notifications fall back to the Site settings email. A startup warning appears if email is half set up. | e2e: a message is saved without email; the public cannot read messages |
| 3 | A kit cannot be published without a Macedonian name. On the public site an empty Macedonian field shows the English text instead of a blank. | e2e: an English-only kit is refused, then publishes once the Macedonian name is added. "Test kutija" now shows its name on the Macedonian site |
| 4 | Intro progress is time-based and the close is shorter. **Main cause found by profiling:** a 2.4 s freeze while the marble track measured its path. It now takes about 0.1 s. | First visit until usable: desktop 6.9 → 3.4 s, phone (4× slower CPU) 12 → 4.5 s. The track still draws the same |
| 5 | Titles end in "· INVENTO" | Crawler: all pages |
| 6 | A branded share image (`/og.png`) on every page without its own | Crawler: `og:image` on all pages |
| 7 | The floating Order sticker is hidden on the order page. It steps aside over the hero facts and buttons, a kit's price and buy column, and the footer | Headless phone test |
| 8, 9 | An empty field says "required". "Contact me by email" needs an email address | Unit tests and the phone form |
| 10 | The 404 tab title is "Страницата не постои · INVENTO" | Browser |
| 11 | Policy and About pages get a description from their text | Crawler |
| 12 | Product data uses full image URLs | Code |
| 13 | The cart drops kits that no longer exist and trims quantities to today's limit | Headless test: 9 → 5, the unknown kit removed |
| 14 | The hero box sits lower on phones, so the floating parts no longer touch "ГРАДИ." | Phone screenshot |
| 16 | Startup warning when Resend has no from-address | Code |

**After the fixes:** lint, typecheck, 72 unit tests, the build and **105 / 105 e2e tests** pass, and axe finds no violations on any page in either language, on desktop or phone.

Still to do at deploy: set `CLIENT_IP_HEADER` / `TRUSTED_PROXY_HOPS` for the chosen host, run `pnpm migrate` (new `contact_messages` table), and re-test the rate limit on the live site.
