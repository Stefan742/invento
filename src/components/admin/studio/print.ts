/** Things to print and put in the box. Same drawing tools as the posts, plus a QR code. */
import qrcode from 'qrcode-generator'

import { circle, fitSize, logo, NAVY, nextId, ORANGE, para, robot, text, YELLOW } from './art'
import type { Ctx, Template } from './shared'

const SHADE = '#F5C24D' // yellow, one step darker

/** A QR code as one path, `size` wide with its corner at (x, y). Level M: still scans when a bit worn. */
export function qrPath(data: string, x: number, y: number, size: number): string {
  const qr = qrcode(0, 'M')
  qr.addData(data)
  qr.make()
  const n = qr.getModuleCount()
  const k = size / n
  let d = ''
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) {
      if (!qr.isDark(row, col)) continue
      let run = 1
      while (col + run < n && qr.isDark(row, col + run)) run++
      d += `M${(col * k).toFixed(3)} ${(row * k).toFixed(3)}h${(run * k).toFixed(3)}v${(k + 0.05).toFixed(3)}h-${(run * k).toFixed(3)}z`
      col += run - 1
    }
  return `<path transform="translate(${x} ${y})" d="${d}" fill="${NAVY}" shape-rendering="crispEdges"/>`
}

/** Where the ticket's code leads: the "send your build" form, on whatever address the site has now. */
export const ticketUrl = (site: string) => `${site}/mk/hall-of-fame#send`
/** Addresses that will not last: a printed code must not point there. */
export const isTemporary = (site: string) => /localhost|127\.0\.0\.1|\.up\.railway\.app|\.vercel\.app/.test(site) || !site.startsWith('https://')

const ticket: Template = {
  id: 'print-ticket',
  group: 'print',
  name: 'Билет за диплома (во кутијата)',
  w: 1480,
  h: 700,
  mm: 138, // printed width: six fit on an A4 sheet
  fields: [
    { key: 'thanks', label: 'Thank you / Благодарност', type: 'text', default: 'ФАЛА ШТО ГРАДИШ СО НАС!' },
    { key: 'l1', label: 'Line 1 / Ред 1', type: 'text', default: 'БИЛЕТ ЗА' },
    { key: 'l2', label: 'Line 2 / Ред 2', type: 'text', default: 'ДИПЛОМА' },
    { key: 'sub', label: 'Text / Текст', type: 'textarea', default: 'Сликај ја градбата, прати ја\nи дипломата е твоја!' },
    { key: 'scan', label: 'Under the code / Под кодот', type: 'text', default: 'СКЕНИРАЈ' },
    { key: 'who', label: 'Small text under the code / Мал текст', type: 'text', default: 'заедно со родител' },
  ],
  caption: '',
  note: (c: Ctx) =>
    isTemporary(c.site)
      ? { warn: true, text: `Do not print yet: the code leads to the test address ${c.site}. Once you have your own domain, open this page again and download a new ticket. / Не печатете уште: кодот води до тест-адресата. Кога ќе имате свој домен, преземете нов билет.` }
      : { warn: false, text: `The code leads to ${ticketUrl(c.site)}. Scan a printed one before you order many. / Скенирајте еден отпечатен билет пред да нарачате повеќе.` },
  render: (c) => {
    const id = nextId('tk')
    const thanks = c.v.thanks.trim()
    const ts = fitSize(thanks, 610, 57, c.measure)
    const tw = c.measure(thanks, `800 ${ts}px 'Fira Sans Extra Condensed', 'Arial Narrow', sans-serif`) + 72
    const sub = para(c.v.sub, { x: 84, y: 500, size: 36, font: 'body', weight: 600, maxWidth: 620, measure: c.measure, lineHeight: 1.42, maxLines: 2 })
    return `<rect width="1480" height="700" fill="#FFFFFF"/><defs><mask id="${id}"><rect x="20" y="20" width="1440" height="660" rx="44" fill="#fff"/><circle cx="1010" cy="20" r="42" fill="#000"/><circle cx="1010" cy="680" r="42" fill="#000"/></mask></defs>
      <g mask="url(#${id})"><rect width="1480" height="700" fill="${YELLOW}"/><rect x="1010" width="470" height="700" fill="${ORANGE}"/>${circle(70, 640, 210, SHADE)}${circle(900, 40, 170, SHADE)}</g>
      <path d="M1010 84 V620" stroke="${NAVY}" stroke-width="8" stroke-dasharray="2 24" stroke-linecap="round"/>
      ${thanks ? `<g transform="rotate(-2 400 118)"><rect x="80" y="76" width="${tw.toFixed(1)}" height="92" rx="46" fill="${NAVY}"/>${text(thanks, { x: 80 + tw / 2, y: 122 + ts * 0.34, size: ts, anchor: 'middle', fill: YELLOW })}</g>` : ''}
      ${text(c.v.l1, { x: 80, y: 262, size: fitSize(c.v.l1, 820, 82, c.measure) })}${text(c.v.l2, { x: 80, y: 425, size: fitSize(c.v.l2, 860, 188, c.measure) })}
      ${sub.svg}${logo(84, 586, 200, NAVY)}${robot({ cx: 850, cy: 535, w: 210, eyes: 'wink', mouth: 'smile', tilt: 8 })}
      <rect x="1059" y="94" width="372" height="372" rx="26" fill="#FFFFFF"/>${qrPath(ticketUrl(c.site), 1085, 120, 320)}
      ${text(c.v.scan, { x: 1245, y: 562, size: fitSize(c.v.scan, 390, 92, c.measure), anchor: 'middle' })}${text(c.v.who, { x: 1245, y: 610, size: 32, font: 'body', weight: 600, anchor: 'middle' })}`
  },
}

export const PRINT: Template[] = [ticket]
