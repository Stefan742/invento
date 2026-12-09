# SKLOPI stickers

About 70 stickers in 8 groups. The mascot is **Склопи**, the robot head from the logo.
`contact-sheet.png` shows all the finished ones at a glance.

| Group | Who makes it | Status |
|---|---|---|
| 1 · Склопи the mascot (14) | Nano Banana, see `NANO-BANANA-PROMPTS.md` | prompts ready |
| 2 · "I built it!" badges (14) | made here | **done** |
| 3 · The kits (6) | Nano Banana | prompts ready |
| 4 · Cute parts and tools (12) | Nano Banana | prompts ready |
| 5 · Word stickers (7): ГРАДИ, ИСТРАЖУВАЈ, СОЗДАВАЈ, СКЛОПИ, КЛИК, ГЕНИЈАЛЕЦ, ШИЗИК | made here | **done** |
| 6 · Ideas and science (6) | Nano Banana | prompts ready |
| 7 · Packaging (6) | made here | **done** |
| A · Склопи in action (12), also the Viber/WhatsApp reactions | Nano Banana | prompts ready |
| E · Peeking Склопи (6), for laptop and box edges | Nano Banana | prompts ready |
| F · Склопи's faces (14), no words | made here | **done** |
| G · Build-your-own-Склопи sheet (A5, 24 parts) | made here | **done**, `sheets/` |
| H · Collector's passport (A6 card) + one stamp per box | made here | **done**, `sheets/` + `h-*` stickers |

The first Viber pack (Склопи's head with a speech bubble) was dropped on 2026-12-10; groups A and F
replace it.

## Files

- `print/`: transparent PNG, longest side about 2300 px. That is sharp up to about 19 cm wide
  (300 dpi). The white edge around each sticker is the cut line: sticker printers (e.g. a local
  print shop, Stickerapp, Sticker Mule) make the die-cut contour from it automatically.
- `digital/`: 512×512 transparent PNG and WebP, with a margin. This is the size WhatsApp sticker
  packs need; Viber and Instagram accept it too.
- `sheets/`:
  - `build-your-own-sklopi-A5.png`: the sheet as it looks (A5, 300 dpi).
  - `build-your-own-sklopi-A5-for-cutting.png`: the same with a transparent page, so a sticker printer finds each part's cut line ("kiss-cut sticker sheet").
  - `passport-A6-print.pdf`: the passport card, front and back, 148 × 105 mm plus 3 mm bleed, ready for a printer. PNG previews next to it.
  - The passport has 6 slots: 01 Мини катапулта, 02 Тркачка кола, 03–06 "Наскоро". Stamps for 01 and 02 are `h-01-kutija` and `h-02-kutija`. Add a stamp and rename a slot in `scripts/stickers.tsx` when a new box is ready.
- `svg/`: the source art. The text only shows correctly with the Fira Sans Extra Condensed font
  installed (free from Google Fonts).

## Changing or adding one

The stickers made here are drawn in code (`scripts/stickers.tsx`), using the site's font, the logo's
robot head and the site's illustrations. Change the text or colours there, then run:

```
pnpm stickers
```

It needs an internet connection (it loads the font from Google Fonts) and rewrites every file in
`print/`, `digital/` and `svg/` plus the contact sheet.

## The Nano Banana ones

Send the pictures you like to the developer. They get the grey background removed, an even white
border, and the same `print/` and `digital/` exports, so the whole set matches.
