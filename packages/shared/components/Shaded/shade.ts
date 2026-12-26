/**
 * The paints of the shaded drawings (docs/drawing-style.md): one light, from the upper left,
 * on every ball, liquid, piece of metal and glass in every game.
 *
 * A paint takes a drawing's own flat colour and gives an SVG paint, so a drawing keeps its
 * colours and its key: `fill={ball('#0d9488')}` where it said `fill="#0d9488"`. The flat colour
 * stands behind the gradient as SVG's own fallback (`url(#…) #0d9488`), so a drawing whose
 * gradient is missing is flat, never empty.
 *
 * The gradients live once per page, in an empty SVG at the end of `<body>`, and are made the
 * first time a colour asks for one. A gradient of each drawing's own would need an id of its own
 * in every copy, and a flask of moving particles would carry dozens.
 */

const NS = 'http://www.w3.org/2000/svg';
const ROOT_ID = 'kvenno-shades';

type Rgb = [number, number, number];

function parse(color: string): Rgb | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

const toHex = (rgb: Rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

/** `color` moved towards `to` by `share`, 0–1. A colour that is not a hex code comes back as it is. */
export function mix(color: string, to: string, share: number): string {
  const a = parse(color);
  const b = parse(to);
  if (!a || !b) return color;
  return toHex(a.map((v, i) => v + (b[i] - v) * share) as Rgb);
}

export const lighter = (color: string, share: number) => mix(color, '#ffffff', share);
/** Darker towards a deep blue-grey rather than black, which reads as dirt on a pale colour. */
export const darker = (color: string, share: number) => mix(color, '#16242e', share);

interface Stop {
  at: number;
  color: string;
  opacity?: number;
}

interface Gradient {
  type: 'linearGradient' | 'radialGradient';
  /** Where the gradient runs, in the shape's own box. */
  box: Record<string, string>;
  stops: Stop[];
}

function defs(): SVGDefsElement {
  const found = document.getElementById(ROOT_ID);
  if (found) return found.firstElementChild as SVGDefsElement;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('id', ROOT_ID);
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  // Not `display: none`: a browser does not paint with a gradient that is not rendered.
  svg.style.position = 'fixed';
  svg.style.top = '0';
  svg.style.left = '0';
  svg.style.pointerEvents = 'none';
  const holder = document.createElementNS(NS, 'defs');
  svg.appendChild(holder);
  document.body.appendChild(svg);
  return holder;
}

/** The gradient under `id`, made if the page does not have it yet, as a paint over `flat`. */
function paint(id: string, flat: string, make: () => Gradient): string {
  if (typeof document === 'undefined' || !document.body) return flat;
  if (!document.getElementById(id)) {
    const { type, box, stops } = make();
    const el = document.createElementNS(NS, type);
    el.setAttribute('id', id);
    for (const [name, value] of Object.entries(box)) el.setAttribute(name, value);
    for (const stop of stops) {
      const s = document.createElementNS(NS, 'stop');
      s.setAttribute('offset', String(stop.at));
      s.setAttribute('stop-color', stop.color);
      if (stop.opacity !== undefined) s.setAttribute('stop-opacity', String(stop.opacity));
      el.appendChild(s);
    }
    defs().appendChild(el);
  }
  return `url(#${id}) ${flat}`;
}

const idOf = (kind: string, color: string) => `kv-${kind}-${color.trim().slice(1).toLowerCase()}`;

/** A ball: an atom, an ion, a particle. Lit from the upper left, darkest at the lower right. */
export function ball(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('ball', color), color, () => ({
    type: 'radialGradient',
    box: { cx: '0.35', cy: '0.3', r: '0.8' },
    stops: [
      { at: 0, color: lighter(color, 0.7) },
      { at: 0.35, color: lighter(color, 0.08) },
      { at: 1, color: darker(color, 0.5) },
    ],
  }));
}

/** `ball()` for a dot drawn in HTML, such as one in a key: a CSS `background`. */
export function ballCss(color: string): string {
  if (!parse(color)) return color;
  return `radial-gradient(circle at 35% 30%, ${lighter(color, 0.7)}, ${lighter(color, 0.08)} 40%, ${darker(color, 0.4)} 100%)`;
}

/** How light a colour looks, 0–1. */
function lightness(color: string): number {
  const rgb = parse(color);
  return rgb ? (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255 : 1;
}

/**
 * A ball that carries a symbol, such as an ion with its charge: the same light, held weak enough
 * that the symbol keeps its contrast, whether it is dark on a pale ball or white on a deep one.
 */
export function token(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('token', color), color, () => {
    const pale = lightness(color) > 0.6;
    return {
      type: 'radialGradient',
      box: { cx: '0.32', cy: '0.26', r: '0.88' },
      stops: [
        { at: 0, color: lighter(color, pale ? 0.75 : 0.45) },
        { at: 0.4, color },
        { at: 1, color: darker(color, pale ? 0.24 : 0.42) },
      ],
    };
  });
}

/** `token()` for a ball drawn in HTML, such as an atom that is a button: a CSS `background`. */
export function tokenCss(color: string): string {
  if (!parse(color)) return color;
  const pale = lightness(color) > 0.6;
  return `radial-gradient(circle at 32% 26%, ${lighter(color, pale ? 0.75 : 0.45)}, ${color} 42%, ${darker(color, pale ? 0.24 : 0.42)} 100%)`;
}

/** Which way a round thing lies: it stands up, or it lies along the page. */
export type Along = 'up' | 'across';
/** The light runs across a round thing: sideways on one that stands, downwards on one that lies. */
const lightOver = (along: Along): Record<string, string> =>
  along === 'up' ? { x1: '0', y1: '0', x2: '1', y2: '0' } : { x1: '0', y1: '0', x2: '0', y2: '1' };

/** A liquid in round glass, or a gas in a cylinder: darker at the walls, light in the middle. */
export function liquid(color: string, along: Along = 'up'): string {
  if (!parse(color)) return color;
  return paint(idOf(along === 'up' ? 'liquid' : 'liquid-across', color), color, () => ({
    type: 'linearGradient',
    box: lightOver(along),
    stops: [
      { at: 0, color: darker(color, 0.24) },
      { at: 0.16, color: lighter(color, 0.12) },
      { at: 0.5, color: lighter(color, 0.3) },
      { at: 0.86, color },
      { at: 1, color: darker(color, 0.28) },
    ],
  }));
}

/** A liquid in round glass seen from straight above: darkest in the ring against the wall. */
export function pool(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('pool', color), color, () => ({
    type: 'radialGradient',
    box: { cx: '0.42', cy: '0.38', r: '0.62' },
    stops: [
      { at: 0, color: lighter(color, 0.4) },
      { at: 0.7, color },
      { at: 1, color: darker(color, 0.26) },
    ],
  }));
}

/** The surface of a liquid seen from a little above. */
export const surface = (color: string) => lighter(color, 0.5);

/** Metal that stands up or lies along the page: a bright line near one edge, dark at the other. */
export function metal(color: string, along: Along = 'up'): string {
  if (!parse(color)) return color;
  return paint(idOf(`metal-${along}`, color), color, () => ({
    type: 'linearGradient',
    box: lightOver(along),
    stops: [
      { at: 0, color: darker(color, 0.18) },
      { at: 0.2, color: lighter(color, 0.6) },
      { at: 0.42, color: lighter(color, 0.12) },
      { at: 0.75, color: darker(color, 0.12) },
      { at: 1, color: darker(color, 0.42) },
    ],
  }));
}

/** A solid with a dull face, lit from above: a tool's casing, a stopper, a heap of powder. */
export function matte(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('matte', color), color, () => ({
    type: 'linearGradient',
    box: { x1: '0', y1: '0', x2: '0', y2: '1' },
    stops: [
      { at: 0, color: lighter(color, 0.28) },
      { at: 0.3, color },
      { at: 1, color: darker(color, 0.28) },
    ],
  }));
}

/** A flat thing seen straight on: paper, a ruler, a card. Little enough shade to read on. */
export function paper(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('paper', color), color, () => ({
    type: 'linearGradient',
    box: { x1: '0', y1: '0', x2: '0', y2: '1' },
    stops: [
      { at: 0, color: lighter(color, 0.35) },
      { at: 0.35, color },
      { at: 1, color: darker(color, 0.1) },
    ],
  }));
}

/** Empty glass: clear in the middle, grey-blue at the walls. */
export function glass(along: Along = 'up'): string {
  return paint(along === 'up' ? 'kv-glass' : 'kv-glass-across', 'none', () => ({
    type: 'linearGradient',
    box: lightOver(along),
    stops: [
      { at: 0, color: '#9fb4c0', opacity: 0.55 },
      { at: 0.1, color: '#e9f1f5', opacity: 0.5 },
      { at: 0.5, color: '#ffffff', opacity: 0.12 },
      { at: 0.9, color: '#dfe9ee', opacity: 0.5 },
      { at: 1, color: '#90a7b5', opacity: 0.6 },
    ],
  }));
}

/** The streak of light down the left of a glass. */
export function glare(): string {
  return paint('kv-glare', 'none', () => ({
    type: 'linearGradient',
    box: { x1: '0', y1: '0', x2: '0', y2: '1' },
    stops: [
      { at: 0, color: '#ffffff', opacity: 0.95 },
      { at: 1, color: '#ffffff', opacity: 0.25 },
    ],
  }));
}

/** The soft shadow under something that stands on the bench. */
export function shadow(): string {
  return paint('kv-shadow', 'none', () => ({
    type: 'radialGradient',
    box: { cx: '0.5', cy: '0.5', r: '0.5' },
    stops: [
      { at: 0, color: '#24323a', opacity: 0.38 },
      { at: 1, color: '#24323a', opacity: 0 },
    ],
  }));
}

/**
 * The light round something that shines by itself: a lit bulb, burning magnesium. Only there, since
 * a thing that is lit from outside has none.
 */
export function shine(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('shine', color), 'none', () => ({
    type: 'radialGradient',
    box: { cx: '0.5', cy: '0.5', r: '0.5' },
    stops: [
      { at: 0, color: '#ffffff', opacity: 1 },
      { at: 0.3, color: lighter(color, 0.5), opacity: 0.95 },
      { at: 1, color, opacity: 0 },
    ],
  }));
}

/**
 * Something spread out whose edge is not sharp: the electrons round a nucleus, before the student
 * knows how they are arranged. It is not a surface, so no light falls on it.
 */
export function haze(color: string): string {
  if (!parse(color)) return color;
  return paint(idOf('haze', color), 'none', () => ({
    type: 'radialGradient',
    box: { cx: '0.5', cy: '0.5', r: '0.5' },
    stops: [
      { at: 0, color, opacity: 0.6 },
      { at: 0.55, color, opacity: 0.38 },
      { at: 1, color, opacity: 0 },
    ],
  }));
}

/** The line round glass. */
export const GLASS_LINE = '#7d95a3';
/** Water, and a colourless solution. */
export const WATER = '#a9d8e7';
