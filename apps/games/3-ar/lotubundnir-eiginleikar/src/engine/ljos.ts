/**
 * Light from an excited electron: the gap it falls through, and the photon that carries the
 * energy away. One gap, one photon: λ = hc/E.
 */

/** h·c in J·m, from the exact values of the two. */
export const HC = 6.62607015e-34 * 2.99792458e8;

/** The wavelength in nm of a photon from a gap given in 10⁻¹⁹ J. */
export const wavelength = (gap: number): number => (HC / (gap * 1e-19)) * 1e9;

/** The gap natríum's yellow light comes from: 3p to 3s, 589 nm. */
export const SODIUM_NM = 589;
/** What the student sets, in hundredths of 10⁻¹⁹ J, so that no step gathers rounding. */
export const GAP = { least: 270, most: 500, start: 300 } as const;

/** The setting whose wavelength reads 589 nm. */
export const isSodium = (hundredths: number): boolean =>
  Math.round(wavelength(hundredths / 100)) === SODIUM_NM;

/** The colour the eye sees, by the usual borders of the visible spectrum. */
const COLORS: readonly { upTo: number; name: string }[] = [
  { upTo: 450, name: 'fjólublátt' },
  { upTo: 495, name: 'blátt' },
  { upTo: 570, name: 'grænt' },
  { upTo: 590, name: 'gult' },
  { upTo: 620, name: 'appelsínugult' },
  { upTo: Infinity, name: 'rautt' },
];
export const colorName = (nm: number): string => COLORS.find((c) => nm < c.upTo)!.name;

/** Corners of the spectrum on a screen; the colours between them run in a straight line. */
const CORNERS: readonly [nm: number, r: number, g: number, b: number][] = [
  [390, 110, 0, 170],
  [440, 60, 0, 255],
  [490, 0, 190, 235],
  [510, 0, 200, 60],
  [560, 150, 205, 0],
  [582, 250, 205, 0],
  [600, 250, 140, 0],
  [645, 230, 20, 0],
  [750, 140, 0, 0],
];

/** The colour a wavelength is drawn in, as a hex code. */
export function colorOf(nm: number): string {
  const last = CORNERS[CORNERS.length - 1];
  const at = Math.min(last[0], Math.max(CORNERS[0][0], nm));
  const i = Math.max(
    1,
    CORNERS.findIndex(([corner]) => corner >= at)
  );
  const [from, to] = [CORNERS[i - 1], CORNERS[i]];
  const share = (at - from[0]) / (to[0] - from[0]);
  const part = (k: 1 | 2 | 3) =>
    Math.round(from[k] + (to[k] - from[k]) * share)
      .toString(16)
      .padStart(2, '0');
  return `#${part(1)}${part(2)}${part(3)}`;
}
