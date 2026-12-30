/**
 * The two real boxes seen from the side, as SVG strings for the studio. Sizes are millimetres taken
 * from the product files (kits/car/src/geometry.mjs, kits/catapult/src/geometry.mjs), so a reel shows
 * the shape people will really build. x = forward, y = down, the floor (or the base) is y = 0.
 */
import { WOOD_DARK } from '@/components/brand/logo-art'

import { NAVY, ORANGE, TEAL, WOOD, YELLOW } from './art'

const LIGHT = '#F3D3A4'
const LINE = `stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`
const f = (n: number) => n.toFixed(2)
type Pt = [number, number]

/** The same corner rounding as the cut file uses for the race-car silhouette. */
function smooth(pts: Pt[], n = 2): Pt[] {
  let p = pts
  for (let k = 0; k < n; k++)
    p = p.flatMap((a, i): Pt[] => {
      const b = p[(i + 1) % p.length]
      return [
        [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
        [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
      ]
    })
  return p
}
const path = (pts: Pt[]) => `M${pts.map(([x, z]) => `${f(x)} ${f(-z)}`).join(' L')} Z`

/* ---------- the racing car ---------------------------------------------------------------------- */

export const CAR = { rear: { x: 30, z: 30, r: 30 }, front: { x: 175, z: 20, r: 20 }, hook: { x: 140, z: 35.5 }, length: 208 }
const CAR_PANEL = path(
  smooth([
    [8, 17], [60, 14], [196, 11], [204, 14], [207, 22], [192, 28], [152, 36], [134, 52],
    [100, 54], [86, 43], [42, 42], [30, 50], [6, 59], [1, 53], [4, 40],
  ]),
)

export const carPanel = (fill = WOOD, details = true) =>
  `<path d="${CAR_PANEL}" fill="${fill}" ${LINE}/>${
    details
      ? `<circle cx="112" cy="-34" r="10" fill="${YELLOW}" ${LINE}/>
         <path d="M150 -26.5 H168 M146 -30.5 H162" stroke="${WOOD_DARK}" stroke-width="2" stroke-linecap="round"/>`
      : ''
  }`

/** A wheel at the origin: rim ring and five spokes, as engraved on the real discs. */
export function carWheel(r: number, turn = 0, tyre = false) {
  const spokes = [0, 1, 2, 3, 4]
    .map((k) => {
      const a = ((90 + k * 72) * Math.PI) / 180
      return `<path d="M${f(7 * Math.cos(a))} ${f(-7 * Math.sin(a))} L${f((r - 6.5) * Math.cos(a))} ${f(-(r - 6.5) * Math.sin(a))}" stroke="${WOOD_DARK}" stroke-width="2.6" stroke-linecap="round"/>`
    })
    .join('')
  return `<g transform="rotate(${f(turn)})"><circle r="${r}" fill="${LIGHT}" ${LINE}/>${tyre ? `<circle r="${r - 1.6}" fill="none" stroke="${ORANGE}" stroke-width="2.6"/>` : ''}<circle r="${r - 5}" fill="none" stroke="${WOOD_DARK}" stroke-width="1.8"/>${spokes}<circle r="4.4" fill="${WOOD_DARK}" ${LINE}/></g>`
}

export const crossPiece = () => `<rect x="-3" y="-13" width="6" height="24" rx="1.5" fill="${WOOD_DARK}" ${LINE}/>`
export const dowel = (len = 60) => `<rect x="${-len / 2}" y="-3" width="${len}" height="6" rx="3" fill="${LIGHT}" ${LINE}/>`

/**
 * The whole car standing on y = 0. `see` 0..1 fades the near side away, so the hub and the rubber
 * band show. `wound` = turns of the band on the hub; `turn` = how far the big wheels have turned.
 */
export function car(o: { turn?: number; see?: number; wound?: number; band?: string } = {}) {
  const { turn = 0, see = 0, wound = 0, band = TEAL } = o
  const { rear, front, hook } = CAR
  const small = (turn * rear.r) / front.r // same distance on the floor
  const near = 1 - 0.86 * see
  // The band comes in over the top of the hub, so when it pulls, the wheels turn forwards.
  const coil = 7 + Math.min(5.5, wound * 1.5)
  const strand = `<path d="M${hook.x} ${-hook.z} L${rear.x + 1} ${f(-(rear.z + coil))}" fill="none" stroke="${NAVY}" stroke-width="${f(6.4 - Math.min(1.6, wound * 0.4))}" stroke-linecap="round"/><path d="M${hook.x} ${-hook.z} L${rear.x + 1} ${f(-(rear.z + coil))}" fill="none" stroke="${band}" stroke-width="${f(3.6 - Math.min(1.4, wound * 0.35))}" stroke-linecap="round"/>`
  const turns = Array.from({ length: Math.ceil(wound) }, (_, i) => `<circle r="${f(6.8 + i * 1.7)}" fill="none" stroke="${i % 2 ? '#0092B3' : band}" stroke-width="1.9"/>`).join('')
  const hub = `<g transform="translate(${rear.x} ${-rear.z})"><circle r="${f(Math.max(11, coil + 1.6))}" fill="${LIGHT}" ${LINE}/>${turns}<g transform="rotate(${f(turn)})"><rect x="-1.7" y="-11.6" width="3.4" height="5" rx="1" fill="${NAVY}"/></g><circle r="3.6" fill="${WOOD_DARK}" ${LINE}/></g>`
  return `<g>
    <g transform="translate(${rear.x} ${-rear.z})">${carWheel(rear.r, turn, true)}</g><g transform="translate(${front.x} ${-front.z})">${carWheel(front.r, small)}</g>
    ${carPanel(see ? '#DDB07C' : WOOD, false)}
    <g transform="translate(70 -21)">${crossPiece()}</g><g transform="translate(140 -28)">${crossPiece()}</g>
    ${strand}${hub}
    <g opacity="${f(near)}">${carPanel()}<g transform="translate(${rear.x} ${-rear.z})">${carWheel(rear.r, turn, true)}</g><g transform="translate(${front.x} ${-front.z})">${carWheel(front.r, small)}</g></g>
  </g>`
}

/* ---------- the catapult ------------------------------------------------------------------------ */

export const CATAPULT = { pivot: [135, 20] as Pt, loaded: 180, stop: 135, length: 190 }
const SUPPORT = 'M78 -4 L78.5 -2 L80 -0.5 L82 0 L86 0 L86 4 L96 4 L96 0 L140 0 L140 4 L154 4 L154 0 L156 0 L158 -0.5 L159.5 -2 L160 -4 L134.5 -69.7 L132.8 -72.6 L130.4 -75 L127.4 -76.7 L124.2 -77.6 L120.8 -77.6 L117.5 -76.7 L106.3 -72 L103.4 -70.3 L93.9 -62.8 L91.5 -60.4 L89.8 -57.4 L78.1 -5 Z'
const ARM = 'M0 -8 L-3.1 -7.4 L-5.7 -5.7 L-7.4 -3.1 L-8 0 L-7.4 3.1 L-5.7 5.7 L-3.1 7.4 L0 8 L50 8 L51 6.3 L53 6.3 L54 8 L64 8 L65 6.3 L67 6.3 L68 8 L78 8 L79 6.3 L81 6.3 L82 8 L104 8 L104 -8 L82 -8 L81 -6.3 L79 -6.3 L78 -8 L68 -8 L67 -6.3 L65 -6.3 L64 -8 L54 -8 L53 -6.3 L51 -6.3 L50 -8 Z'
const STOP_HOLES: Pt[] = [[135, 20], [101.8, 52.5], [111.3, 59.95], [122.5, 64.7]]
const STOP: Pt = [111.3, 59.95]

export const catBase = () => `<rect x="0" y="0" width="190" height="7" rx="2.5" fill="${WOOD}" ${LINE}/>`
export const catSupport = (fill = WOOD) =>
  `<path d="${SUPPORT}" fill="${fill}" ${LINE}/>${STOP_HOLES.map(([x, y]) => `<circle cx="${x}" cy="${-y}" r="3.4" fill="${NAVY}"/>`).join('')}`
/** Arm with the cup, turning point at the origin, lying along +x with the cup side up. */
export const catArm = () =>
  `<g><path d="${ARM}" fill="${LIGHT}" ${LINE}/><rect x="86" y="-16.5" width="48" height="8.5" rx="2" fill="${ORANGE}" ${LINE}/></g>`
export const ball = (r = 11) => `<circle r="${r}" fill="${YELLOW}" ${LINE}/><circle cx="${-r * 0.35}" cy="${-r * 0.35}" r="${r * 0.22}" fill="#FFF3D0"/>`

/** Where the middle of the ball is when the arm stands at `deg` (180 = pulled back, flat). */
export function ballAt(deg: number): Pt {
  const a = (deg * Math.PI) / 180
  const [u, v] = [119, 27]
  return [CATAPULT.pivot[0] + u * Math.cos(a) + v * Math.sin(a), CATAPULT.pivot[1] + u * Math.sin(a) - v * Math.cos(a)]
}

/** The whole catapult on its base. `arm` in degrees; the ball lies in the cup unless `ballSvg` is false. */
export function catapult(o: { arm?: number; withBall?: boolean } = {}) {
  const { arm = CATAPULT.loaded, withBall = true } = o
  const [px, pz] = CATAPULT.pivot
  const a = (arm * Math.PI) / 180
  // band: from the arm's middle notch to the stop dowel
  const n: Pt = [px + 66 * Math.cos(a), pz + 66 * Math.sin(a)]
  const band = `<path d="M${f(n[0])} ${f(-n[1])} L${STOP[0]} ${-STOP[1]}" stroke="${NAVY}" stroke-width="6" stroke-linecap="round"/><path d="M${f(n[0])} ${f(-n[1])} L${STOP[0]} ${-STOP[1]}" stroke="${TEAL}" stroke-width="3.2" stroke-linecap="round"/>`
  const b = ballAt(arm)
  // +x of the arm drawing points along the arm; mirrored so the cup faces forwards and up.
  const armSvg = `<g transform="translate(${px} ${-pz}) rotate(${f(-arm)}) scale(1 -1)">${catArm()}</g>`
  return `<g>${catBase()}${catSupport('#DDB07C')}${withBall ? `<g transform="translate(${f(b[0])} ${f(-b[1])})">${ball()}</g>` : ''}${armSvg}${band}${catSupport()}<circle cx="${px}" cy="${-pz}" r="5.5" fill="${LIGHT}" ${LINE}/><circle cx="${STOP[0]}" cy="${-STOP[1]}" r="5.5" fill="${LIGHT}" ${LINE}/></g>`
}
