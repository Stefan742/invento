# ASSETS NEEDED

`brand/` was empty, so every illustration is a **placeholder SVG** drawn in the brand style (flat palette fills, thick rounded navy outlines). All illustrations render through one component, `src/components/illustrations/Illustration.tsx`.

**To replace one with real art:** put the file in `public/art/` and register it in `src/components/illustrations/overrides.ts`, e.g. `box: '/art/box.svg'`. Every use on the site switches to the real file, with no other code changes.

## Illustrations (placeholders in `src/components/illustrations/shapes.tsx`)

| Name | Used for | Replace with | Notes |
|---|---|---|---|
| `box` / `box-closed` | Hero, preloader, kit cards, empty states, sold-out block | `public/art/box.svg` (+ `box-closed.svg`) | **Redrawn 2026-11-26** as a finished open cardboard box (three-quarter view, four flaps, taped when closed); standalone files in `docs/brand/`. Still replaceable, but the preloader and hero turn each of the four flaps on its hinge (geometry in `box-flaps.ts`), so a replacement needs the same corner geometry or new flap code. |
| `logo` | Not used any more (old INVENTO mark: the box with a rising gear) | | Replaced on 2026-12-09 by the SKLOPI logo, see below. |
| `gear`, `gear-orange`, `gear-teal` | Difficulty rating, section decorations | `public/art/gear.svg` | |
| `rocket` | Hero parts, How-it-works step 4 | `public/art/rocket.svg` | |
| `bulb` | Hero parts, How-it-works step 3, FAQ header | `public/art/bulb.svg` | |
| `wrench` | Error page, policy page headers | `public/art/wrench.svg` | |
| `bolt`, `nut`, `spring`, `peg` | Questions-section pile (physics in M4) | `public/art/<name>.svg` | Simple, recognisable silhouettes work best for physics. |
| `catapult` | Intro section, gallery header | `public/art/catapult.svg` | |
| `marble` | 404 page, marble track (M4) | `public/art/marble.svg` | Orange ball. |

## Logo and wordmark

| Asset | Currently | Replace with |
|---|---|---|
| Logo (header) | **Owner's SKLOPI logo (2026-12-09)**, traced as SVG in `src/components/brand/logo-art.ts` (letters + wooden robot head as the "O") | done |
| Footer wordmark | the same SKLOPI logo, one SVG per letter so the letters can pop up | done |
| Favicon / app icon | `src/app/icon.svg`, the robot head (regenerate with `pnpm export:brand`) | done |
| Default share image (OG) | navy card with the SKLOPI logo (`src/app/og.png/route.tsx`) | or upload a 1200×630 image in Admin → Site settings → SEO defaults |
| Logo files for print / social media | `docs/brand/sklopi-logo.svg`, `sklopi-logo-on-navy.svg`, `sklopi-robot.svg` | |

## Photos (upload in the admin, no code needed)

| Where | Currently | Needed |
|---|---|---|
| Kit hero + gallery (Admin → Kits) | generated "SAMPLE PHOTO" images | real product photos of each kit, square works best, ≥1600 px |
| Customer builds (Admin → Customer builds) | 6 generated "SAMPLE BUILD" images | real build photos **with parent consent** (hands and builds, no faces) |
