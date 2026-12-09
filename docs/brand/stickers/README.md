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
| 8 · Viber / Instagram pack (8) | made here | **done** |

## Files

- `print/`: transparent PNG, longest side about 2450 px. That is sharp up to about 20 cm wide
  (300 dpi). The white edge around each sticker is the cut line: sticker printers (e.g. a local
  print shop, Stickerapp, Sticker Mule) make the die-cut contour from it automatically.
- `digital/`: 512×512 transparent PNG and WebP, with a margin. This is the size WhatsApp sticker
  packs need; Viber and Instagram accept it too.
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
