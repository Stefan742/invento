# OWNER TODO

Things only you (the owner) can do or decide. Nothing here blocks development; the site shows "coming soon" or hides the feature until you fill it in.

## Test site (https://sklopi.up.railway.app)

- [ ] Open `/admin` on the test site and **create your admin account** (your own email and a strong password).
- [ ] The Railway trial is free for **30 days or $5 of usage**, whichever comes first. Before that, decide: upgrade to Hobby ($5/month) or let it stop. See `docs/DEPLOY-RAILWAY.md`.

## Instagram

- [ ] Fill in the **Instagram handle** in Site settings once the account exists: it appears on the posts.
- [ ] Make posts in **Admin → Instagram studio**: edit the texts, press Download. Reels (MP4) need **Chrome or Edge on a computer**.
- [ ] Real photos of the boxes make the kit posts much better: upload them on each kit in Admin → Kits.

## Business details (enter in Admin → Site settings)

- [ ] **Viber number** (international format, e.g. `+38970123456`). Until it is set, all Viber buttons are disabled, including "Send the order on Viber" on the thank-you page.
- [ ] Orders: open one in **Admin → Shop → Orders**, set the status, save, then press **"Send on Viber"**: Viber opens with the customer; paste (long-press → Paste) and send. Change the wording in **Site settings → Orders → Order messages**.
- [ ] **Phone display** text (e.g. `070 123 456`).
- [ ] **Instagram handle** and URL. The home gallery's giant `@handle` and the Instagram buttons appear once set.
- [ ] **Email** for customers. Also choose the email that receives order notifications (`ORDER_NOTIFY_EMAIL`, M3).
- [ ] **City** (optional, shown on the contact page).

## Orders and email

- [ ] Create a **Resend** account (or tell us your preferred email provider) and verify a sending domain once you have one. Until then, order emails only appear in the server log.
- [ ] Choose the inbox that receives **order notifications and contact messages** (`ORDER_NOTIFY_EMAIL`, or simply fill in the email in Site settings). Contact messages are also always saved in **Admin → Shop → Messages**, so check there until email is set up.
- [ ] Optional: a free **Cloudflare Turnstile** key, if spam ever gets past the built-in checks.
- [ ] Try the full flow on your phone: add to cart → order form → success page → "Open Viber" / "Copy order summary".
- [ ] Decide your routine for **cancelled orders** (cancelling puts the stock back automatically, once) and for **data deletion requests** (each order has an "Anonymise personal data" checkbox).

## Motion review (Gate 2)

- [ ] Watch the recordings in `docs/screenshots/m4/` (`.webm`, opens in any browser) and tell us what to change: speed, how much motion, anything that feels too much on a phone.
- [ ] Once the site is online, try the home page on your own phone, especially opened from an Instagram link.

## Products and prices (Admin → Kits)

- [ ] **Delete the "Test kutija" kit** (created while trying the admin, English fields only), or fill in its Macedonian fields.
- [ ] Fill in the **Macedonian** fields first when adding a kit (switch the language at the top of the edit screen). The admin will not publish a kit without a Macedonian name.
- [ ] Tick **"Featured / Најпопуларна"** on one kit at most, so the badge means something (today 3 of 4 have it).
- [ ] Decide the launch range (1–3 kits). Replace the three **sample kits** (Mini catapult, Hydraulic arm, Gear machine), or edit them into real ones and **untick "isPlaceholder"**.
- [ ] **Prices** in MKD. Empty = "Price coming soon" on the site.
- [ ] **Batch sizes / stock** (`stockTotal`, `stockRemaining`). The sample "14 of 20" is not real.
- [ ] **Lead-time text** in your own words (e.g. "Ships within 5 days"). Empty = nothing shown.
- [ ] Photo gallery per kit: choose **Side scroll** or **Carousel**, and tick **Move automatically** if you like (Admin → Kits → Photos).
- [ ] Real **What's in the box / What you need at home / materials / build time** per kit.
- [ ] **Safety notes** per kit. The default text "Recommended for ages X–Y. Adult supervision recommended." must be confirmed by you.
- [ ] Confirm the age claim **"designed for ages 6–12, adult supervision recommended"** used across the site.

## Delivery and payment

- [ ] **Price for every box** (Admin → Kits → Price & stock). A box without a price shows as "Наскоро" and cannot be ordered.
- [ ] **Delivery price** once you know it: Admin → Site settings → Orders. Until then customers see "+ достава", and you can type the price into each order before sending the "accepted" message.
- [ ] **Your Instagram** (Admin → Site settings → Contact), since customers can choose to be written to there.
- [ ] **Privacy page:** it should also mention the Instagram username customers may leave with an order.

- [ ] Choose a **courier**, **delivery cost** (`shippingFlatFee` in Site settings; empty = "confirmed on Viber") and realistic **delivery times**.
- [ ] Confirm the "How it works" wording once delivery/payment rules are decided (Admin → Home page → How it works).
- [ ] Review the **order success note** ("what happens next") in Site settings.

## Legal and compliance (not legal advice: please get proper advice)

- [ ] Choose a **business legal form** and open a business bank account.
- [ ] **Toy / product safety** requirements for kits sold to children in Macedonia (labelling, age warnings, small parts, any certification). The site makes **no** safety or certification claims until you confirm them.
- [ ] **Distance selling / consumer law**: return period, information duties, who pays return shipping.
- [ ] **Invoicing** for cash-on-delivery sales.
- [ ] Review and rewrite the four **DRAFT policy pages** (Shipping, Returns, Privacy, Terms) and **About**. Each is marked "DRAFT: needs owner/legal review" on the page.
- [ ] **Privacy:** decide how long order data is kept; confirm the reasoning that **no cookie banner is needed** (the public site sets no cookies; the cart and preloader flag use the browser's local storage only and are strictly functional; analytics, if any, will be cookieless). Please confirm with legal advice.

## Content to review

All copy below is a **draft** written for you to approve or rewrite. It makes no claims about safety, certification or what children learn. Edit in the admin where marked; the rest lives in `src/i18n/messages/mk.json` / `en.json` (ask us, or edit the text between quotes).

| Copy | Where | What to check |
|---|---|---|
| Slogan ГРАДИ. ОТКРИВАЈ. СОЗДАВАЈ. / BUILD. DISCOVER. CREATE. | Admin → Home page → Hero | from your brand: confirm the English |
| Hero subline "Wooden build-it-yourself kits for curious minds aged 6 to 12" | Admin → Home page → Hero | age range |
| Intro "a small engineering adventure: wooden parts, clear instructions…" | Admin → Home page → Hero & intro | tone |
| How it works, 4 steps (pick, send order, we confirm on Viber, pay on delivery) | Admin → Home page → How it works | **delivery and payment wording** once the courier and rules are set |
| 6 FAQ answers | Admin → FAQs | they only state the agreed model: order request, Viber confirmation, cash on delivery, ages 6–12, small batches |
| About page | Admin → Pages → About | add your story (placeholder in brackets) |
| Shipping, Returns, Privacy, Terms | Admin → Pages | **DRAFT: needs owner/legal review**, marked on each page |
| Kit texts, contents, materials, build times | Admin → Kits | all three kits are samples marked ПРИМЕР / SAMPLE |
| Default safety line "Recommended for ages X–Y. Adult supervision recommended." | messages: `kits.safetyDefault` | **confirm**; shown when a kit has no safety notes of its own |
| Footer "Направено во Македонија / Made in Macedonia" | messages: `common.madeIn` | **confirm** this origin claim (kits made with a local woodworker) |
| Order success "what happens next" | Admin → Site settings → Orders | your words, placeholder in brackets |
| Orders paused message, delivery note | Admin → Site settings → Orders | wording |
| Customer confirmation email | `src/lib/email.ts` | wording (uses the success note above when set) |
| Preloader line "You've landed on a building site. Follow the instructions." | messages: `preloader.line` | tone |
| Error / 404 texts ("The marble rolled off the track") | messages: `notFound`, `error` | tone |
- [ ] **Testimonials:** only real words from real customers, with permission. The section stays hidden until at least one real, published testimonial exists.
- [ ] **Customer builds:** only with parent consent; prefer hands and the build, no children's faces or full names.

## Hall of Fame (children's photos)

- [ ] **Before inviting real families:** have someone who knows Macedonian data-protection rules check the form's consent text and the privacy text below.
- [ ] Add this to Admin → Pages → Privacy (the live page is yours, so it was not changed):
  - mk: „Сала на славните. Кога родител испраќа градба: фотографија, име и возраст на детето и контакт од родителот (Viber или е-пошта). По одобрување ги објавуваме само фотографијата, името и возраста, и само со согласност од родителот. Контактот го користиме само за дипломата. Фотографијата и податоците ги бришеме кога ќе побарате.“
  - en: "Hall of Fame. When a parent sends a build: a photo, the child's first name and age, and the parent's contact (Viber or email). After approval we publish only the photo, first name and age, and only with the parent's consent. The contact is used only for the diploma. We delete the photo and details whenever you ask."
- [ ] Decide how long to keep entries you reject, and delete them (deleting an entry also deletes its photo).
- [ ] New builds arrive in Admin → Hall of Fame with the status Waiting. The site does not notify you yet (same open question as for orders), so look there regularly.
- [ ] Until it is checked you can close the form: Admin → Site settings → Hall of Fame.

## Ticket for the box

- [ ] **Print only after you have your own domain:** Admin → Instagram studio → "Билет за диплома". Download the A4 PDF again then; the code follows the site's address.
- [ ] Print one sheet, cut one ticket and scan it with two phones before ordering many. Paper of 250–300 g feels like a real ticket.

## Brand assets

- [ ] Drop the real logo, brand image, packaging and kit photos into `brand/` (see `ASSETS_NEEDED.md`).

## Testing on a real phone

- [ ] Open the site from an **Instagram link** on your phone (the in-app browser behaves differently) once it is online, and tell us anything that looks off.

## Later decisions

- [ ] **Hosting, monthly cost and domain** (Gate 3): read [`docs/HOSTING.md`](docs/HOSTING.md) and approve an option. Recommended: Railway, about $10/month, plus a `.mk` domain at about 900 MKD/year. Then create the accounts in your own name (host, Cloudflare, Resend) and register the domain. Nothing is deployed before you approve.
- [ ] **Analytics:** choose one of the cookieless options in [`docs/ANALYTICS.md`](docs/ANALYTICS.md). We recommend Cloudflare Web Analytics, which is free and also reports real-phone speed. Nothing is installed until you decide; switching it on only takes two environment variables.

## Box 01: mini catapult (product)

- [ ] Find a laser-cutting woodworker. Send `kits/catapult/catapult-woodworker-mk.pdf`, `cut/catapult-4mm.svg` and `cut/test-piece-4mm.svg` (a ready message is in `kits/catapult/README.md`).
- [ ] Get the test-piece result and the real sheet thickness back; I rebuild the cut file for that sheet.
- [ ] Order 1–2 prototypes; test with 2–3 children (building from the guide, throwing, band strength).
- [ ] Buy and test rubber bands (about 32 mm long when flat) and 25 mm soft pom-poms.
- [ ] Print the guide (A5) and target (A4) for the prototype boxes; note what confused the children.
- [ ] Check toy-safety rules for selling (see the safety item above) before the first sale.

## Box 02: racing car (product)

- [ ] Send `kits/car/cut/car-4mm.svg` (and the test piece) to the woodworker with box 01, or after the catapult prototype.
- [ ] Prototype: test motor bands (about 90–100 mm long when flat, or two linked) and tyre bands for the Ø54 groove.
- [ ] Print the guide (A5) and the finish sheet (A4) for the prototype boxes.
