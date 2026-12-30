# DECISIONS

Short log of non-obvious choices and why. Newest at the bottom of each milestone.

## M0: Foundations

- **Project location:** `invento-web/` sits next to the brief folder at the top of the owner's `invento/` folder (`invento/invento-web`), not inside the doubly nested `invento-brief/invento-brief/`, which looks like an unzip artifact. The brief is copied into `docs/brief/` so it is versioned.
- **Own git repository:** `invento-web` has its own `.git` and pushes to `github.com/Stefan742/invento`. (The owner's home folder is itself a git repo; it was not touched.)
- **Versions (verified on npm, 2026-11-25):** Payload 3.94.2, Next.js 16.4.6, React 19.2, next-intl 4.16, Tailwind CSS 4.3, Zod 4, Zustand 5. Scaffolded with `create-payload-app@3.94.2 -t blank --db postgres`, then trimmed (GraphQL removed, example route removed). Exact versions are pinned by `pnpm-lock.yaml`.
- **Node 24.22.3, pinned per project.** Payload 3.94 requires Node `^22.23.5 || ^24.22.3 || >=26.13.1`. The dev machine had 22.16, so `.npmrc` sets `use-node-version=24.22.3`: pnpm downloads and uses that Node for all scripts without changing the system install. `.nvmrc` holds the same version for CI and hosts.
- **Local Postgres on port 5433** (`docker-compose.yml`) because a separate PostgreSQL was already listening on 5432 on the dev machine.
- **Env var name `DATABASE_URI`** (as in the brief), not the template's `DATABASE_URL`.
- **Next.js 16 `proxy.ts`** replaces `middleware.ts` (renamed in Next 16). The matcher excludes `/admin`, `/api`, `/_next` and files with an extension.
- **Locale detection:** `/` uses `Accept-Language` (next-intl best-fit matching against `mk`/`en`), so only browsers that prefer English get `/en`; everything else gets `/mk`. **No locale cookie** (`localeCookie: false`): the public site sets no cookies, which keeps the "no consent banner" reasoning simple (see OWNER_TODO). hreflang alternates come from page metadata (`alternateLinks: false` in next-intl, to avoid duplicates).
- **Fonts (chosen on the `/dev/fonts` glyph test page, by eye):**
  - Display: **Fira Sans Extra Condensed 800/900**. Heavy, truly condensed, all Macedonian letters (Ѓ ѓ Ќ ќ Ѕ ѕ Љ љ Њ њ Џ џ) are drawn properly and the slogan keeps its punch in Cyrillic. Oswald was a close second (lighter max weight). Alumni Sans is too narrow/spiky at small sizes; Roboto Condensed is less condensed; Unbounded is wide (doesn't fit the giant-condensed system). **Bebas Neue is rejected:** Google Fonts ships it Latin-only, so Cyrillic falls back to a system font.
  - Body: **Onest**. Designed with Cyrillic in mind, friendly geometric shapes, very readable at 16–18 px. Manrope and Rubik were fine; Nunito felt too round for a "premium engineering" brand.
  - Both self-hosted via `next/font/google`, subsets `latin` + `cyrillic` only.
- **ESLint** uses `eslint-config-next` 16's native flat configs (the template's `FlatCompat` setup needed a package that is not installed).

## M1: CMS and data

- **Drafts instead of `isPublished` on Kits and Pages.** Both use Payload versions/drafts (`Save draft` / `Publish`), which is exactly "save without publishing". A second `isPublished` checkbox would be a confusing duplicate, so the publish state is Payload's `_status`. Builds, Testimonials and FAQs (no drafts) keep an `isPublished` checkbox.
- **Kits also carry `isPlaceholder`.** The seeded sample kits imitate real products, so they are flagged and hidden in production like the sample testimonials/builds. Untick the flag (or delete the kit) when real kits exist.
- **Sample stock numbers.** One sample kit has stock 14/20 (the copy-deck example) to show the stock bar; it is a placeholder like the kit itself. Prices are `null` on every kit.
- **Difficulty is a number 1–3** (not a select) so it sorts and renders as gears directly.
- **Rendering and revalidation.** All public pages render on request (`dynamic = 'force-dynamic'` in the locale layout); data comes from `unstable_cache` entries tagged per collection. Payload `afterChange`/`afterDelete` hooks call `revalidateTag(tag, { expire: 0 })`, so admin edits show on the next request with no stale window. Why: owner edits must be live in seconds, and the build needs no database (simpler CI and deploys). Cost: one cached-data render per request, which is cheap.
- **Access:** default deny. Public reads go through the local API with `overrideAccess: false`, so Payload's own rules apply (published only). Orders and Users: admin only for every operation. The public REST API returns 403 for `orders`/`users` (e2e-tested). Builds are additionally filtered to `consentConfirmed = true` in the data layer (defence in depth), and cannot be published without consent (field validation).
- **Login lockout:** Payload's built-in `maxLoginAttempts: 5`, `lockTime: 15 min`.
- **GraphQL disabled.** Not used; smaller attack surface.
- **Uploads:** images only (JPEG/PNG/WebP/AVIF), 8 MB limit, converted to WebP; sizes `thumb` 400, `card` 800, `hero` 1600, `og` 1200×630.
- **Seeding:** `payload run src/seed/index.ts`. Placeholder photos are rendered from our own SVG illustrations with sharp and labelled "SAMPLE PHOTO"/"SAMPLE BUILD". The script uses top-level `await` because `payload run` exits as soon as the module finishes loading.
- **Live Preview:** not added yet; revisit in M5 if cheap.
- **Admin language** is English (Payload has no Macedonian admin translation); every field description is written in English + Macedonian.
- **Migrations:** dev uses schema push; `src/migrations/*_initial.ts` was generated for production and verified against an empty database (46 tables).

## M2: Static site

- **Hero layout:** the slogan is a 3-row grid with the box sitting beside ОТКРИВАЈ (rows: ГРАДИ / box + ОТКРИВАЈ / СОЗДАВАЈ). An absolutely centred box over the words hurt legibility at every width.
- **Empty gallery state:** when there are no published builds, the home gallery shows illustrated dashed "Your build here" frames rather than hiding the section, which keeps the colour-world rhythm before the footer. The `/gallery` page shows a short text instead.
- **Placeholder labels on screen:** sample testimonials and builds show a yellow "ПРИМЕР / SAMPLE" badge so nobody mistakes them for real ones during review.
- **Kit page ordering in M2:** the cart arrives in M3. Until then the kit page shows the orders-paused / not-orderable message when relevant, otherwise Viber/Instagram buttons (disabled until contacts are set in Site settings).
- **Contact form deferred to M3**, together with the rate limiting and honeypot it needs (shared with the order route). The contact page shows Viber/Instagram/email from settings.
- **Cart icon in the header deferred to M3** (nothing to count yet). The "Порачај / Order" sticker links to `/kits` until the cart drawer exists.
- **Accordions use native `<details>`:** keyboard-accessible and working without JavaScript.
- **Lightbox uses native `<dialog>`:** focus trap, Esc and focus return come from the browser; arrow keys move between photos; without JS each thumbnail is a plain link to the image.
- **"How it works" numbers** are navy with an orange offset shadow (orange text on a paper card would break the contrast rule).
- **Metadata routes** (`robots.ts`, `sitemap.ts`) live at the app root; inside the `(frontend)` group the `[locale]` segment captured `/robots.txt`.
- **OG image** is generated by `next/og` with Latin text only (the built-in OG font has no Cyrillic); the owner can set a real default share image in Site settings.
- **Same-origin media URLs are made relative** (`toRelative` in `src/lib/media.ts`), because Payload returns absolute URLs once `serverURL` is set and `next/image` would reject `localhost`.

## Security audit (M2)

- `sharp` bumped to 0.35.5 (librsvg CVE). `happy-dom` (via `@lexical/headless`) forced to `^21.0.4` with a pnpm override (two advisories).
- **Accepted exception:** `esbuild <=0.24.2` inside `drizzle-kit → @esbuild-kit` (moderate, GHSA-67mh-4wv8-2f99). It affects esbuild's own dev server, which this project never runs; the package is only used by the migration CLI. Re-check when Payload updates drizzle-kit.

## M3: Orders

- **One order route, `POST /api/order`.** It is the only way an order is created. Checks run in order: body size (16 KB) → per-IP rate limit → JSON → shared Zod schema (the same file the form uses, `src/lib/order.ts`) → honeypot → signed form token → optional Turnstile → pause switch → database transaction. Errors return a short code (`stock`, `paused`, `spam`, …) that the form shows in the visitor's language.
- **Stock without overselling:** inside one Payload transaction the route locks each kit row (`SELECT … FOR UPDATE`, in kit-id order to avoid deadlocks), re-reads the kit, checks it, and decrements through `payload.update`. Going through Payload (not raw SQL) keeps the admin's draft/version record in sync, so the admin always shows the real stock. If any line fails, the whole transaction rolls back. E2E-tested: two simultaneous orders for the last piece → exactly one succeeds.
- **Owner edits win:** if the owner has a kit open, an order arrives, and the owner then saves the old stock number, the owner's value is kept (as the brief asks). To be explained in the owner guide.
- **Order reference:** PostgreSQL sequence `order_ref_seq`, created by migration and formatted `SKL-0001` (`INV-` before 2026-12-15; older orders keep their number, because customers already have it, and the count simply continues). Sequences never roll back, so a failed order leaves a gap: references are unique and never reused, but not gap-free.
  - **M5 fix:** in development, Payload's schema push drops the sequence (it is not in Payload's schema). A recreated sequence restarted at 1 and collided with existing references. Every order now ensures the sequence exists and has caught up with the highest reference already used (`setval(greatest(...))`), and the unique index on `ref` stays the final guard.
- **Public token:** 24 random bytes (base64url) for the success URL. The success page shows only the reference, items and totals, is `noindex`, and sends no referrer.
- **Cancel restores stock once** (`beforeChange` hook on Orders, guarded by a hidden `stockRestored` flag, never above the batch size). Un-cancelling does not take stock again; the owner adjusts by hand (the field description says so).
- **Anti-spam:** honeypot field `website` (visually hidden, `aria-hidden`); **minimum time-to-submit via an HMAC-signed form token** issued when the page renders (≥ 3 s, ≤ 6 h; enforced on the server without trusting the client clock); rate limit 5 requests / 10 min per IP (`ORDER_RATE_LIMIT`); Cloudflare Turnstile only when both keys are set.
- **Rate limiter is in memory, per server instance.** Fine for one small server. If the host runs several instances or serverless functions, move it to the database or a KV store (revisit at M6). The client IP is the first `X-Forwarded-For` hop, which is only trustworthy behind a proxy that sets it: verify on the chosen host.
- **Emails:** Resend through Payload's official adapter when `RESEND_API_KEY` is set; otherwise Payload prints emails to the console (dev). Owner notification goes to `ORDER_NOTIFY_EMAIL`; the customer gets a plain mk/en confirmation only if they gave an email. Emails are sent **after** the transaction commits, and a failed email never undoes an order. Logs contain the order reference only, never personal data.
- **Viber:** the success page opens `viber://chat?number=+…` and offers **"Copy order summary"** (reference, items, total; no personal data) to paste into the chat. A pre-filled message is not promised: Viber does not officially document a draft parameter for `viber://chat` links (only a community answer mentions `&draft=`), and the app must be installed. Instagram is the fallback.
- **Cart:** Zustand + `persist` in localStorage (`invento-cart-v1`) storing only kit ids and quantities. Titles, prices and availability always come fresh from the server catalog in the layout, so a kit that sells out while in someone's cart is flagged there, and the server rejects it anyway. Storage failures (private mode) fall back to memory. The store rehydrates after mount to avoid hydration mismatches.
- **Cart drawer uses the native `<dialog>`;** quantity steppers are 44 px+ buttons; cart updates are announced through an `aria-live` region.
- **CSV export** (`GET /api/orders/export.csv`, admin only, button above the Orders list). UTF-8 with BOM so Excel shows Cyrillic. Cells that could be read as formulas get a leading `'`, except E.164 phone numbers.
- **Privacy requests:** an "Anonymise personal data on save" checkbox on each order replaces name, phone, city and address with `ANONYMIZED` and removes email and notes; reference, items and totals stay for bookkeeping. Irreversible (the description says so).
- **Contact form:** emails the owner directly (`ORDER_NOTIFY_EMAIL`, else the Site settings email); nothing is stored. Same honeypot, signed token and rate limit as orders.
- **Error text colour `#B3261E`** (5.9:1 on paper) is the one non-palette colour, used only for form error messages, so errors never look like brand accents.
- **"New orders" count in the admin nav:** skipped (nice-to-have). The Orders list sorts newest first and filters by status.

## M4: Signature motion

- **Libraries (verified 2026-11-25):** GSAP 3.15.1 under its Standard "no charge" licence (free for commercial use, all plugins included since 2025; the licence only excludes tools that compete with Webflow), Lenis 1.3.28, Matter.js 0.20.0. All loaded with dynamic `import()` only where used: GSAP + ScrollTrigger on the home page, Matter.js only when the Questions section comes near, Lenis only on fine-pointer desktops. Pages other than home load no animation library.
- **One switch per feature:** `NEXT_PUBLIC_MOTION_OFF=all` or a comma list (`smooth, header, cursor, preloader, hero, marble, reveals, showcase, hiw, gallery, physics, footer`). For QA, `?motion=off` (everything) or `?motion=off:marble,physics` (just those) in the URL.
- **Three branches with `gsap.matchMedia()`:** desktop (fine pointer, ≥ 1024 px), touch / mobile, reduced motion (= nothing: static page, no preloader, static parts pile). Lenis, the gear cursor, section circle reveals, the pinned showcase and gallery parallax are desktop only.
- **Content is never trapped:** every element is in the server HTML in its final position. Initial animation states are applied by JS after mount, and everything is reverted on unmount (`gsap.matchMedia().revert()`, canvas/observers/listeners removed). E2E-tested: reduced motion, `?motion=off`, no-JS, and navigating away and back without errors.
- **Preloader:**
  - **When it shows:** home page only, first visit per session. A tiny inline script decides before first paint (adds `html.show-preloader`), so the overlay never flashes. Without JS it never appears.
  - **Skip:** Skip and Escape are wired by that inline script, so they work even before React loads.
  - **Failsafes:** a CSS failsafe removes the overlay after 6 s if the motion script never runs.
  - **Progress and timing:** fonts + window load, blended with a 1.6 s minimum, hard cap 4 s.
  - **Reduced motion:** the preloader is skipped entirely (the brief allows a ≤ 300 ms fade; none is simpler and calmer).
  - **Sequence deviation:** the box slams shut and hands off to the **closed** hero box. Scrolling then opens it. This keeps one story: you put the parts in, then open the box.
- **Hero letters are split on the server** (`aria-hidden` letter spans plus a screen-reader copy of the word). GSAP SplitText's ARIA handling on a `<span>` inside an `<h1>` would have hidden the word from screen readers.
- **ОТКРИВАЈ spotlight** is a radial gradient clipped to the text with an animated CSS variable (no duplicated text); forced-colours mode falls back to plain text.
- **No ScrollTrigger `pin`.** Pinning toggles `position: fixed`, which the browser recorded as layout shift (CLS 0.95 mobile / 2.8 desktop in our measurements). The hero and the desktop showcase use CSS `position: sticky` inside a tall wrapper instead (`home/sticky.ts`): CLS 0.01 / 0, and no jitter with native touch scroll.
- **Marble track on a viewport-sized `<canvas>`,** not a page-tall SVG. It redraws only the samples on screen, only when something moved, at ≤ 1.25× resolution on mobile. The marble follows the viewport (≈ 55 % down) along one Catmull-Rom path through the section anchors, with a small curl under the intro. Each section's track side alternates left/right in the gutter; side changes happen in section padding so the line never crosses text. Content sits above the track (z-index layers inside `<main>`).
- **Track simple triggers (v1 scope):** the showcase gear spins, the Order sticker pops at "Pick your box", the intro catapult flicks. Levers / dominoes / catapult launches stay in the backlog.
- **Section hand-off:** circle reveal from the track side on desktop, with `<main>` temporarily taking the previous section's colour so the area outside the circle matches. Mobile keeps hard edges (cheaper). Hero → intro is the hero dive itself.
- **Physics:**
  - **Rendering:** the existing SVG parts are moved with `transform` from Matter.js positions, not drawn on a canvas, so there is one illustration source.
  - **Bodies and interaction:** desktop has 18 bodies and drag/flick (the wheel listener is removed so the page still scrolls); touch has 8 bodies and no dragging, so native scroll is untouched.
  - **Efficiency:** the engine pauses off-screen and bodies sleep.
- **Gear cursor** keeps the native cursor in text fields and inside dialogs (dialogs live in the browser's top layer above any z-index).
- **Header** ~~hides on scroll down~~ (superseded 2026-11-26 by owner feedback: it stays on screen; navy bar at the top, floating pill once scrolled).
- **Kept as CSS (no JS):** orbiting info buttons bob, testimonial quotes animate in, the cart drawer slides in, the lightbox pops, the mobile menu opens like a lid. The global reduced-motion rule turns them off.
- **Route transitions (lid wipe):** not attempted yet; M5 nice-to-have per the brief.
- **Performance (production build, headless Chromium, mobile emulation 390 px with 4× CPU throttling + slow 4G, scripted scroll through the whole home page in 9 s):**
  - **Mobile:** ≈ 52 fps average (48–57 across runs), LCP 1.9–2.1 s, CLS 0.01.
  - **Desktop:** 60 fps, LCP 0.35 s, CLS 0.
  - **Note:** headless Chromium rasterises canvas in software, so real phones should do better.
  - **Degrades applied to reach this:** viewport-only track drawing, frame skipping, mobile canvas resolution cap, 8 physics bodies on mobile.
  - **Follow-up (M5):** the full page `load` takes ~18 s on slow 4G; that is page weight (fonts, illustrations, sample images), not motion, and belongs to M5's image and font pass.

## M5: Polish and hardening

- **Page weight (mobile, production build):** home 487 → **407 KB**, kit page 332 KB, order page 356 KB.
  - **Cart bundle:** the cart drawer (on every page) imported `computeTotals` from the order module, dragging Zod and libphonenumber into the shared bundle. Pure totals moved to `src/lib/totals.ts` (−59 KB JS).
  - **Fonts:** only the weights used are loaded: display 800 only (900 was never used), and Onest as one variable file per subset, which also gives real 900 weight instead of a synthesised one (−25 KB).
  - **HTML:** inline SVG illustrations make the HTML 36 KB gzipped. That is acceptable; a sprite sheet would break the animated box lid.
- **Measured after M5** (headless Chromium, 390 px, 4× CPU throttle + slow 4G):
  - **Mobile:** 51–54 fps while scrolling the whole page, LCP 2.1–2.3 s, CLS 0.01.
  - **Desktop:** 60 fps, LCP 0.44 s, CLS 0.
  - **INP:** not measurable in this lab setup; the only heavy interaction (add to cart) does no network work. Re-check with field data once analytics is on.
- **Content-Security-Policy (strict, per request):**
  - **Scripts:** `script-src 'self' 'nonce-…' 'strict-dynamic'` (plus Turnstile and, if configured, the analytics origin). Everything else that matters is locked down too: `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`, and `upgrade-insecure-requests` on HTTPS.
  - **Nonce delivery:** `src/proxy.ts` creates the nonce and adds it to the *request* headers before next-intl runs. next-intl forwards request headers, so Next.js stamps the nonce on its own scripts and the layout reads `x-nonce` for the inline preloader script.
  - **Styles:** allow `'unsafe-inline'` (React style attributes, animation libraries); this cannot run scripts.
  - **Payload admin (`/admin`):** outside the proxy, so no CSP. It keeps the general headers; Payload's admin needs its own policy work, which is not worth the risk now.
  - **Verified:** no violations on any page, including the preloader, GSAP/Matter chunks and the order flow (e2e-tested).
- **Other headers:**
  - `Strict-Transport-Security` (1 year, includeSubDomains) only when the site URL is https. **No `preload`:** that is a commitment for the owner to make with the domain.
  - `Cross-Origin-Opener-Policy: same-origin`, plus the existing nosniff, Referrer-Policy, X-Frame-Options and Permissions-Policy.
- **Route transitions:** a lid wipe between pages, built as a plain overlay animated with the Web Animations API (no library), started by a capture-phase click listener. It never blocks or delays navigation: the lid closes (260 ms) while the next page loads and opens (320 ms) when the new route renders, and opens on its own after 1.2 s if a navigation is slow or cancelled. It skips external, new-tab, download, same-page and admin links. Motion flag `transitions`.
- **Accessibility audit:**
  - **axe:** WCAG 2.2 AA tags, zero serious or critical issues on all 13 pages × 2 languages, plus home with reduced motion.
  - **Keyboard pass (e2e):** skip link first; visible focus on every stop; mobile menu, cart drawer and lightbox all keyboard-operable with focus return; FAQ accordions; Tab on the preloader skips it instead of focusing hidden links.
  - **Fixed:** kit cards hid the focus outline of their full-card link. The link keeps its outline and the whole card gets an orange ring.
- **Contrast:** the palette rule is unit-tested (navy on every light colour and every accent on navy ≥ 4.5:1) and axe checks rendered contrast on every page.
- **Analytics:** proposal in `docs/ANALYTICS.md` (Cloudflare Web Analytics recommended: free, cookieless, includes real-user speed; Umami / Plausible alternatives). The code is pre-wired and **off** until `NEXT_PUBLIC_ANALYTICS_PROVIDER` and `NEXT_PUBLIC_ANALYTICS_ID` are set; the CSP then allows that provider automatically.
- **Copy review:** no safety, certification, educational-outcome or superlative claims anywhere. The footer origin line now matches in both languages ("Македонија"). The full list of draft copy and where to edit it is in OWNER_TODO.
- **Audit:** `pnpm audit --prod` unchanged: only the accepted `esbuild` exception inside drizzle-kit (see M2).
- **Review screenshots** (`docs/screenshots/m5/`) are static full-page captures with reduced motion; the motion is reviewed through the M4 recordings.

## M6: Deploy and handover

- **Hosting comparison:** `docs/HOSTING.md` (researched 2026-11-26 from official pricing and terms). Recommended: Railway Hobby (EU West, Amsterdam) + Cloudflare R2 + Resend Free + `.mk` domain, about $10/month. Waiting for owner approval (Gate 3).
  - **Vercel Hobby excluded:** its terms limit it to personal or non-commercial use.
  - **Hetzner excluded for now:** it has restricted new cloud servers since June 2026.
- **Media storage:** `@payloadcms/storage-s3` (pinned 3.94.2, same as Payload), switched on only when `S3_BUCKET` is set, so dev keeps local disk.
  - **Served through Payload:** files are still served through `/api/media/file/*` instead of public bucket URLs. That keeps the Builds consent and draft access rules, leaves `next/image` patterns and the CSP unchanged, and keeps the bucket private.
  - **Schema:** `alwaysInsertFields: true` keeps the DB schema identical with and without the plugin. Migration `storage_s3` adds `media.prefix` and `media._objectkey`.
  - **Not yet tested against a real bucket:** the MinIO images are no longer public, so the first real upload is tested against R2 during deployment.

### Owner feedback before hosting (2026-11-26)

- **Header:** now a floating paper "sticker" pill with the navy outline and hard shadow used across the site. Nav links are in the display font and pop up yellow on hover; the current section is orange. The language toggle is a small segmented pill and the cart is an orange button.
  - **Layout:** the header overlays the top of each page. The first block of every page reserves `--header-h` with a transparent top border, so its own background shows behind the header without fighting padding utilities. The home hero pads itself.
- **Showcase fits the screen:** slide sizes are capped by screen height (`svh`), and while pinned the section fills the screen with its content centred.
  - **Fallback:** if a section is still taller than the screen, `stickyPin` sticks it by its bottom edge, so the order buttons are never cut off. The horizontal scroll starts only once it is stuck.
- **Footer:** the lid over the wordmark is replaced by the INVENTO letters popping up out of an orange "box rim", with an orange hard text shadow. Fully visible without motion. The bottom row leaves room for the fixed order sticker.
- **Gear cursor:** redrawn as a symmetric 8-tooth gear with room for its outline. The old drawing touched the SVG edges, so the teeth looked clipped.
- **Add to cart:** hover lifts the button (bigger hard shadow, yellow, slight tilt) and the cart icon hops. Pressing flattens it. Hover only on devices that have hover.

### Owner feedback, round 2 (2026-11-26)

- **Header has two states:** at the top of every page it is a full-width navy bar (matching the navy hero), and after 24px of scroll it turns into the floating paper pill. It always stays on screen; hiding on scroll down is removed, as the owner asked for a sticky header.
  - **How:** MotionRoot sets `data-scrolled` on the header. The navy bar and the pill are separate layers that crossfade with opacity and transform only, and the controls take their colours from `--ink` / `--ink-contrast`. This is a style state, not a motion feature, so the `header` motion flag is gone. Without JS the header stays the navy bar.
- **Order sticker:** uses the same `btn-pop` hover as Add to cart (lift, yellow, hard shadow, the cart icon hops), on top of its own tilt. The marble's "pop" tween clears its inline transform afterwards so the hover keeps working.

### Box and logo redrawn (2026-11-26)

- **Owner asked for a better, less generic box logo.** Illustrator is installed, but it can only be driven by clicking on screen, so the art is drawn directly as SVG code in `shapes.tsx` (same as all other illustrations). It stays inline, themeable via `--ink` and animatable.
- **Box:** a three-quarter view open cardboard box. Navy walls with an orange gear stamped on the side; the orange inside is shaded so it reads hollow. Two back flaps lean back (orange inner faces), two front flaps fold out (navy outer faces). When closed it has a taped top. Geometry comes from a small `isoBox()` helper, so corners stay consistent.
- **Motion (revised after owner feedback, same day):** the first version swapped a flat closed lid for four open flaps, which did not make sense. Now the box opens like a real one: the two outer flaps (front-left, back-right) meet under the tape, and the two inner flaps lie beneath them. `box-flaps.ts` turns each flap around its hinge edge (free edge = hinge + cos(angle)·inward + sin(angle)·up). The side facing the viewer (navy outside / orange inside) follows from the winding of the projected flap, and the paint order swaps once the back flap is behind the box. The hero and preloader tween a 0→1 progress and call `renderFlaps()`. Outer flaps move in the first half, inner flaps in the second. When open, the front flaps hang over the walls showing their orange inner side, as a real box would.
- **Logo mark** (`logo`): the same box with a yellow gear rising out of it and an orange spark, used in the header and as the favicon (`src/app/icon.svg`).
- **Standalone files:** `pnpm export:brand` renders the components to `docs/brand/*.svg` (light and on-navy versions) and the favicon, so the owner can use them for print and social media.

### Hero fits the screen (2026-11-26)

- **Problem (owner):** on a short screen (852px tall) the box was half under the header while it opened. The hero was taller than the screen, and `stickyPin` (since the showcase fix) sticks a too-tall section by its bottom edge, which pushed the hero's top under the header.
- **Fix:** the hero's slogan, box and spacing are capped by screen height (`svh`), so it fits from about 650px up. `stickyPin` takes `align: 'top' | 'bottom'`: the hero uses `top`, so its box never slides under the header; the showcase keeps `bottom`.
- **Intro screen:** it still shows once per browser tab (first visit), as the brief asks. `/mk?intro` (or `/en?intro`) shows it again, for the owner and for demos.
- **Hero composition on wide screens (xl, 1280px+), owner feedback:** the hero looked empty and the box sat off-centre. Now the first two words share the top row (left / right), the box sits in the exact centre between the rows, and the subline + buttons fill the bottom-right corner beside the last word (absolutely placed in a wrapper, so the heading stays one clean `<h1>`). The words are bigger (`min(12vw, 20svh)`). Below xl the stacked layout stays, because the Macedonian words are too wide to share a row with a centred box.
- **Hero layout from the owner's mockup (replaces the line above):** on xl (1280px+) the hero is a 3-column grid whose middle column is the box: word 1 | box | word 2, then subline | box | fact stickers, then word 3 centred, then the buttons centred. The `<h1>` is a CSS subgrid spanning the first three rows, so the words and the box share tracks with the subline and stickers while the heading stays one element. Word size is `min(18svh, (100vw − box − 10rem) / 8.4)`, so the widest Macedonian word (ОТКРИВАЈ, about 4em) always fits its side column. Below xl everything stacks.
  - **Fact stickers:** "Ages 6–12", "Wooden kits" and "Made in Macedonia". All three are facts already on the site (subline, brief, footer); no new claims. They are `home.heroTags` plus `common.madeIn` in both languages.
  - **Second link:** now "How it works ↓" (to `#how-it-works`), as in the mockup, instead of "Scroll down".

### Macedonia, and refreshing the home page (2026-11-26)

- **"North Macedonia" → "Macedonia"** everywhere, at the owner's request: site text (`common.madeIn`, the hero sticker), the share image, the seeded shipping page (seed file and the existing database page, re-saved through Payload so its cache cleared), and the project docs.
- **Refreshing the home page** used to restore the old scroll position (the browser's default), which with the pinned hero looks like "one section down", and skipped the intro (shown once per tab). Now a **reload** of the home page starts at the top and shows the intro again; in-site navigation back to home still does not replay it. The inline preloader script detects `performance.getEntriesByType('navigation')[0].type === 'reload'`, switches `history.scrollRestoration` to manual and scrolls to the top (again on `load`, because the browser restores late). A reload with a #section in the URL keeps its jump.

## QA review fixes (2026-12-03)

Full review in `docs/QA_REPORT.md`.
- **Client IP for rate limits:** read only what the hosting proxy adds. `CLIENT_IP_HEADER` (a header the host sets itself), else X-Forwarded-For counted `TRUSTED_PROXY_HOPS` entries from the right (default 1). The first entry is whatever the visitor sent, so it was spoofable. Set both at deploy.
- **Form tokens are single-use** once they have created an order or sent a message. They are marked only after success, so a visitor can fix a mistake and resend. Kept in memory, like the rate limiter. A replay gets `expired` ("refresh the page").
- **At most 3 orders per phone number per hour:** stops one script from draining a small batch through many addresses.
- **Contact messages are saved** in a new admin-only collection (Shop → Messages, migration `contact_messages`) before any email. Email is best-effort, so a missing or failing email loses nothing.
  - Order and contact notifications go to `ORDER_NOTIFY_EMAIL`, else the Site settings email.
  - Startup warns if Resend has no from-address, or if production has no Resend at all.
- **Locales fall back to each other on the public site:** every public read passes `fallbackLocale` set to the other language, so an empty Macedonian field shows the English text instead of a blank title or link. The admin still shows empty fields as empty.
  - A kit cannot be **published** without a Macedonian name when edited in English. Admin edits only: the order route and the seed are never blocked.
  - The hook reads the Macedonian version **without passing `req`**. The local API sets `req.locale` on the request it is given, and a first version that passed it wrote the English edit into the Macedonian fields. The e2e test caught it before it shipped.
- **First-visit intro:** time-based progress (it was per frame, so slow phones took about 12 s), 1.2 s minimum, 2.5 s cap, and a shorter close.
- **Main cause of the slow intro: a 2.4 s main-thread freeze** on every home load, found by profiling.
  - The marble track sampled its 9000 px SVG path with `getPointAtLength()` about 1500 times. Chrome re-walks the path from the start on each call, so the cost grows with the square of the length.
  - The track is now sampled from the Bézier maths directly (`samplePath`, linear time, unit-tested), about 0.1 s.
  - Intro until the page is usable: desktop 6.9 → 3.4 s, phone with 4× slower CPU 12 → 4.5 s.
- **SEO:**
  - The title template comes after the shared metadata, which used to overwrite it.
  - Every page shares a branded image: `/og.png`, a static route handler, replaces the segment `opengraph-image`, which child pages with their own openGraph did not inherit.
  - CMS pages get an excerpt as their description when none is set.
  - Product JSON-LD uses absolute image URLs.
  - The 404 page has its own title, a React-hoisted `<title>`, because a nested not-found cannot export metadata.
- **Order sticker:**
  - Hidden on the order pages.
  - Steps aside (fades, `inert`) while an element marked `data-sticker-avoid` is in the lower 45% of the screen: hero facts and buttons, a kit's price and buy column, the footer.
- **Cart:** lines for kits that no longer exist are dropped, and quantities are clamped to the current per-line maximum after the cart loads.

## Rename to SKLOPI and the new logo (2026-12-09)

- **The owner chose the name SKLOPI** ("склопи", "put it together") and a logo: heavy capitals with a wooden robot head as the "O". Every name visitors see changed: header, footer, browser-tab titles, share image, Google data (JSON-LD), emails, admin title, seed text and the local database content.
- **The logo is traced as SVG code, not embedded as a picture** (`src/components/brand/logo-art.ts`). The coordinates are the pixel positions measured on the owner's 1344×768 image; a pixel diff against the original overlaps at about 94 %, with differences of 1-2 px on edges. As code it stays sharp at any size, follows the text colour (paper on navy, navy on light) and can be split per letter for the footer animation. The robot's face always stays navy.
- **One source for every use:** React (header, footer), the favicon and `docs/brand/` files (`pnpm export:brand`), and the share image (an SVG data URL inside `ImageResponse`). The favicon draws the head with thicker outlines so it reads at 16 px.
- **Internal names keep "invento":** the repository, package, database, the cart and intro keys in the browser, CSS class names. Renaming the browser keys would empty every visitor's cart and replay the intro, and nobody sees them.
- **Migration `20261209_204635_sklopi_brand`:** the Site settings name defaults to SKLOPI, and an existing "INVENTO" value is updated.
- **Not renamed yet:** the printed kit guides and laser-cut files in `kits/`.

## Test site on Railway (2026-12-09)

- **Owner chose a temporary test site on Railway's free trial**, not Vercel: Vercel's free plan is non-commercial only and its many short-lived copies would reset the in-memory spam limits. Railway is also the recommended host for launch, so the setup carries over. Details: `docs/DEPLOY-RAILWAY.md`.
- **Settings in the dashboard/API, not `railway.json`:** Railway deprecated config-as-code files (they stop working for older services on 2027-01-01).
- **Client IP:** Railway's edge sets `X-Real-IP`; `CLIENT_IP_HEADER=x-real-ip`. Checked live: faked `X-Real-IP` and `X-Forwarded-For` headers do not reset the order limit.
- **Photos on a Railway volume** (`/app/media`) for the test site. R2 stays the plan for launch only if backups or size call for it.
- **`NOINDEX=true`** keeps the test address out of search engines.
- **`.railwayignore` entries start with `/`:** a bare `kits/` also dropped `src/components/kits/` and broke the build.

## Order messages on Viber (2026-12-10, revised 2026-12-11)

- **The order is final once placed.** The thank-you page says so ("Your order is in… you pay on delivery"); the owner does not ask the customer to confirm. Messages inform, they never ask.
- **One message per stage** (confirmed, in production, shipped, delivered), editable by the owner in **Site settings → Orders → Order messages**, per language, with placeholders `{name} {ref} {items} {total} {address}`. Empty = no message for that stage. The starting texts promise nothing that is not in the order (no delivery times); an unknown total reads "the agreed amount".
- **Admin order:** the message matching the status (a new order gets "confirmed") is shown in the customer's language; "Send on Viber" copies it and opens a Viber chat with the customer. A `ui` field, no data stored.
- **Thank-you page:** "Send the order on Viber" copies the order summary and opens a chat with the shop.
- **Why copy + paste:** Viber's official deep links cannot pre-fill a chat with a phone number (only bot links and `viber://forward`). Automatic Viber messages need paid Viber Business Messages; not now.
- **Migration `20261210_232822_order_messages`** adds the columns and fills the starting texts where empty; it replaces the old seeded thank-you note only if the owner never changed it.

## Instagram studio in the admin (2026-12-11)

- **Where:** a custom admin view at `/admin/studio` (link "Instagram studio" in the sidebar), admins only. It reads the real kits (name, price, stock, ages, build time, photo) and the Instagram handle from Site settings, so posts follow the shop's data.
- **What:** 9 posts, 2 carousels (how it works, FAQ), 8 stories, 5 reels (4 animated + a transparent title overlay for the owner's own video), 6 highlight covers, a bio and hashtags. Every text and caption is editable and saved in the hidden `instagram-studio` global (JSON), migration `instagram_studio`.
- **How it renders:** each template draws SVG (logo art, Склопи, the site's illustrations, the brand fonts). PNG: SVG drawn onto a canvas. MP4: every frame drawn the same way and encoded to H.264 with WebCodecs via **Mediabunny 1.66.5** (pinned; frame-accurate, not a screen recording). Checked: a 6 s reel exports in about 5 s as a valid 1080×1920 avc1 MP4.
- **Fonts:** Fira Sans Extra Condensed 800 and Onest are self-hosted in `public/studio/fonts` (OFL) and embedded into every exported SVG, because an SVG drawn as an image cannot load web fonts.
- **Browsers:** PNG works everywhere; MP4 needs WebCodecs H.264 (Chrome or Edge on a computer). The studio checks first and says so otherwise.
- **No invented content:** default texts are generic; the review template says to use real words only; the giveaway caption leaves the prize and date for the owner.

### More templates (2026-12-30)

- Eight more in `studio/more.ts`: reels "Погоди што градиме!", "Како работи?" (the car) and a countdown; posts "Градба на месецот", "Дали знаеше?" and "Најди го Склопи"; stories "Точно или неточно?" and "Нова диплома!". A gears loop was mocked up and declined by the owner.
- **The car and the catapult are the real ones,** drawn from the measurements in `kits/*/src/geometry.mjs` (`studio/kit-art.ts`). In the car reel the wheels turn exactly as far as the ground moves, and the band winds onto the hub the way the real one does.
- **Children's builds appear only if the entry is approved and the parent ticked Instagram/Facebook.** The filter is in the server query, so no other child ever reaches the page; the contact is not read.
- The countdown uses the box's release date, in whole days in Macedonia, as of the day the video is made.
- Macedonian month names are written out: some browsers do not know mk-MK and answered in English.

### Share picture and box ticket (2026-12-30)

- **The printed A4 diploma is unchanged.** Pictures use a second, bolder card made from its elements (`components/brand/share-art.ts`), chosen by the owner. It is drawn once and used by the studio story and the share picture.
- **Share picture:** `/api/diploma/<token>/picture`, a 1080×1920 PNG with first name, title and medal only (no photo, age or contact). Made on request, private by the same link as the PDF, and gone when the entry is no longer approved. The server has no fonts, so text is written as outlines (`lib/outline-text.ts`, shared with the PDF).
- **The parent shares it, never the site:** the button opens the phone's own share menu; browsers that cannot share pictures download it. The file is fetched before the tap, because phones only open the menu right after one.
- **Box ticket in the studio ("Print, for the box"):** 138 × 65 mm, six on an A4 PDF with cutting marks. White edge on purpose: no bleed needed. The PDF is written by hand (one JPEG at 600 dpi used six times), so no PDF library in the browser.
- **The QR code follows the site's address** (`NEXT_PUBLIC_SITE_URL`), and the studio warns against printing while that is a test address. `qrcode-generator` 2.0.4 (MIT, no dependencies).

## Kraft box and a calmer phone hero (2026-12-11)

- **Box redrawn from the owner's design:** kraft cardboard walls and flaps, orange tape, Склопи printed subtly on the side (darker kraft outline, like a stamp) instead of the gear. Only colours and the side print changed: `BOX` geometry, `flapShapes` and every animation are untouched (checked frame by frame: preloader, hand-off, scroll open, dive).
- **Orange lining, not the teal of the mockup:** the scroll "dive" grows from the box opening into the orange section below, so an orange inside keeps that move seamless. Teal is one line to change back (`LINING` in `box-flaps.ts`).
- **Navy outline on the box everywhere** (hero, preloader, "pick your box"): the kraft box reads on navy without the white outline, as in the mockup. The floating parts keep their paper outline.
- **Phone and tablet hero (below xl) follows the mockup:** box on top, the three words stacked left with only the middle one orange, the subline, one quiet line of facts (instead of three stickers), one full-width button and the "How it works" link under it. The second-language slogan, the bulb by word 2 and the underline/rocket of word 3 show only on xl. Desktop (xl) is unchanged apart from the box.

## Kit photo gallery: carousel and automatic scroll (2026-12-14)

- Per kit, in Admin → Kits → photos: **style** "Side scroll" (as before) or "Carousel" (arrows and dots), and **Move automatically** with seconds per photo (2–15, default 4). Migration `kit_gallery_options`.
- Automatic scrolling stops while the visitor hovers, touches (resumes 4 s after), or has keyboard focus in it, while the photo viewer is open, and when the gallery is off screen; there is always a Pause / Play button (WCAG 2.2.2). It never runs with prefers-reduced-motion.
- Built into the existing `Lightbox` (one photo per view with CSS scroll-snap, so swiping and the no-JS fallback still work).

## Macedonian first for everyone (2026-12-14)

- `/` always redirects to `/mk`; browser language is no longer used (`localeDetection: false`). Before, clearly English browsers were sent to `/en`. English stays one tap away (MK/EN switch) and keeps its own URLs; hreflang `x-default` already pointed to `/mk`. Still no language cookie.

## Two-column desktop hero (2026-12-14)

- **From lg (1024 px):** text on the left (the three stacked words, subline, one facts line, button and link), the big closed box on the right, as in the owner's design. The three-column xl layout, the fact stickers and the second-language slogan are gone.
- **Scroll animation kept on every size** (owner, 2026-12-14): the box opens, the parts pop out, the words split away and the page dives into the orange section, also in the two-column layout. (A first version had turned the box animation off on desktop; reverted.) On lg the parts sit closer to the much bigger box so they stay on screen under the header.
- **Static box is now the closed one** (server HTML and reduced motion); the parts start hidden and only appear when the phone scroll opens the box.
- **Intro hand-off fixed:** the box landed off-centre (147 px high on desktop) because the drop squash left `transformOrigin` at the bottom edge; it now scales from the centre, is measured when the flight starts, and the hero box stays hidden until the two line up exactly (checked: 0 px offset at 1440, 1024 and 390 wide).

## Hall of Fame and diplomas (2026-12-15)

- **No login.** A parent sends a photo, the child's first name and age, and a Viber number or email. Accounts for children would mean passwords and far more personal data for no benefit. The diploma has a private link with a random 192-bit token instead.
- **Every approved build gets a diploma;** medals (gold, silver, bronze, most creative, neatest, best idea) are extra. One Build of the month per month, checked by a hook.
- **Nothing is public before approval,** and approval is refused without the parent's consent. The page receives only first name, age, build, box and medal; the contact never leaves the admin. Instagram/Facebook consent is a separate, optional tick.
- **Photos are in their own collection (`build-photos`),** readable by others only while the entry is approved. They are re-encoded on arrival (removes GPS and phone data), get random file names, skip the image optimizer's cache and are cached for at most 5 minutes, so a removal is quick. Deleting the entry deletes the files.
- **They are stored under `media/build-photos`** because Railway gives one volume. Payload serves any path inside a collection's folder when its read access is plain `true`, so `media` now answers only for files it has a record of (tested in `hall.spec.ts`).
- **The PDF is drawn with pdfkit, all text as outlines** (fontkit and the site's own fonts): no font problems on any phone or printer, about 20 KB, created on request and never stored. fontkit is pinned to 3.0.0.
- **Sending is by hand on Viber** (copied message + opened chat), like the order messages: Viber has no free way to send automatically.
- **Migration `order_messages` rewritten in plain SQL.** It used the Payload API, which reads with today's schema, so every new database failed on columns added later. Databases that already ran it are not affected. Rule: migrations never use the Payload API.

## Ordering: sent, then accepted (2026-12-15)

- **The customer sends an order, the owner accepts it and writes.** The customer never confirms, copies or sends anything. The "order sent" page says so and shows what happens next. Opened again later, it shows the order's current state. This replaces "send the order on Viber" with a copied summary.
- **The status is what the customer sees.** The "accepted" message carries the link to their private order page (`{link}`), which shows the five stages and where the order is now. Changing the status in the admin updates that page; nothing is sent automatically. No name, phone or address is on it.
- **One page, three numbered steps** (box and price, address, where to write). A step's number turns into a tick when it is complete, using the same Zod schema as the server.
- **Contact is Viber or Instagram only** (the owner does not call). Viber uses the phone the courier needs anyway; Instagram asks for a username. The email field and the customer email are gone; old orders keep their values.
- **A kit needs a price to be ordered;** without one it counts as "coming soon" everywhere, including the order route.
- **The delivery price can come later.** Site settings → delivery price, for every order. While it is empty the total reads "1.100 ден. + достава", and the owner types it into the order: the total and the message follow.
- **Saved texts were updated by migration only where they were still the seeded ones.** The policy pages (drafts for legal review) were not touched.
- **Bug fixed:** a kit named in only one language could not be ordered or cancelled in the other, because saving its stock validated the missing title. `saveStock` now saves in a language that has a name.

## Kits that can't be ordered yet (2026-12-15)

- **Closed-box card** (owner's choice): navy card, the taped SKLOPI box instead of the photo, orange tape for "Наскоро", paper tape for "Распродадено". The same state shows on the kit page and in the home showcase. "Most popular" is hidden on a kit that is not out yet.
- **Release date and time** per kit (Admin → Kits → Price & stock, visible while "Coming soon" is ticked). At that moment **ordering opens by itself**; `getAvailability` compares the date on the server, so pages, the cart and the order route agree and the visitor's clock never decides. An empty date means "Coming soon" without a countdown.
- **Sold-out kits count down to the next batch** (`nextDropDate`, now with a time), but reopen only when the owner enters new stock: a date does not prove there are boxes.
- **At zero the page asks the server again** after a random 0.5–3 s, then every 6 s up to 10 times (clocks differ). The ticking seconds are hidden with prefers-reduced-motion; the exact date is always there as text.
- **"Tell me when it's out"** copies a message about the kit and opens the shop's Viber chat. Nothing is stored on the site, so there is no waiting list to protect; the owner replies by hand.

## Box 01: mini catapult (product files, 2026-11-26)

- **One model, all files.** `kits/catapult/src/geometry.mjs` holds every measurement. The laser files, the woodworker spec, the guide's isometric pictures and the parts drawings are generated from it (`pnpm kit:catapult`), so they cannot drift apart. PDFs are printed from HTML with the Playwright Chromium already used for tests, in the site's fonts and colours.
- **Mechanism:** a tension catapult. The arm turns on a 6 mm dowel; a rubber band from an arm notch to a second "stop" dowel swings it up until it hits that dowel. Stop holes at arm angles 150° / 135° / 120° give 60° / 45° / 30° launches; notches at 52 / 66 / 80 mm give three power levels. The geometry was checked so the band always pulls the arm forward, the arm and cup clear the base and supports through the whole swing, and the cup is held by a tab through both cup plates.
- **No glue, no tools; can't be assembled wrong.** Tab-and-slot supports with tabs of different lengths (10 / 14 mm), so a flipped support doesn't fit. The left support is cut mirrored, so its engraving reads from outside.
- **Fits are final sizes.** The woodworker compensates kerf. A test piece checks real sheet thickness and dowel fit first; `--t=<mm>` rebuilds for a measured sheet.
- **Engraving uses a built-in single-line font,** so the laser software needs no fonts and the file has only red (cut) and blue (engrave) lines.
- **Claims:** the guide has the standard "not for under 3, small parts" warning and play-safety rules, but no safety, certification or performance claims. Distances, build time and band size are left to the prototype test.

## Box 02: rubber-band racing car (product files, 2026-11-26)

- **Shared kit tools.** The catapult's generic code moved to `kits/shared/`: 2D helpers, the engraving font, the cut-file writers, the isometric renderer, flat drawings, page styles + PDF printing, and a 12-page guide template (`guide.mjs`). The catapult was rebuilt after each move and its cut files, pictures and HTML stayed byte-identical. Box 02 is built on the shared tools.
- **No woodworker spec for box 02** (owner request). The cut files and test piece are still generated, because they come from the same model, and box 01's spec sheet explains the same colours and fits.
- **Mechanism:** two race-car side panels hold a back axle (3-disc Ø60 wheels with a groove for a rubber-band tyre) and a front axle (2-disc Ø40 wheels). The motor band runs from a slot hook in the front cross piece to a notched hub on the back axle. It slips off at the end of the run, so the car coasts. Cross-piece tabs of different heights make the frame impossible to assemble wrong; the left panel is cut mirrored so its engraving reads from outside.
- **Claims:** the guide repeats only facts from the geometry (Ø60 wheel ≈ 19 cm per turn) and a well-known history fact (first petrol car, 1886). Band sizes and distances are left to the prototype.
