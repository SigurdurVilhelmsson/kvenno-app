/**
 * What a wrong number is, where the number itself says so.
 *
 * A first wrong verdict does not give the answer (`docs/game-ux-standard.md`),
 * so it has to say something else that helps: the mistake, when the answer
 * typed is the number a known mistake produces, and otherwise the method. The
 * mistakes are read off the value here, never guessed: a slip is named only
 * when the answer is the number that slip gives, so a rounding or a typo gets
 * the method and no accusation.
 *
 * No sentence here prints the answer, and `slips.test.ts` holds each of them
 * to that for every problem the game poses.
 */

import { isAbsolutelyClose, isRelativelyClose, PH_TOLERANCE } from './grade';

/** How close a typed number must be to a slip's number to be read as that slip. */
const SLIP_RELATIVE = 0.05;

export type XSlip = 'rotin' | 'styrkurinn' | 'veldisvisir';

/**
 * A wrong x = [H⁺] in Æfa: Ka · C with the root forgotten, C itself, or the
 * right digits with the wrong power of ten.
 */
export function xSlip(value: number, ka: number, c: number, x: number): XSlip | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  if (isRelativelyClose(value, ka * c, SLIP_RELATIVE)) return 'rotin';
  if (isRelativelyClose(value, c, SLIP_RELATIVE)) return 'styrkurinn';
  const decades = Math.round(Math.log10(value / x));
  if (decades !== 0 && isRelativelyClose(value / 10 ** decades, x, 0.02)) return 'veldisvisir';
  return null;
}

export const X_SLIP_TEXT: Record<XSlip, string> = {
  rotin: 'Þetta er Ka · C, sem er x² en ekki x: kvaðratrótina vantar.',
  styrkurinn:
    'Þetta er C sjálft, en aðeins hluti sýrunnar klofnar, svo x er miklu minna en C. Notaðu Ka.',
  veldisvisir:
    'Tölustafirnir stemma en veldisvísirinn ekki. Athugaðu formerkið á veldisvísinum og hvort kommunni hafi verið hliðrað.',
};

/** What a wrong x gets when no slip can be read off it: the method, as the hints give it. */
export const X_METHOD =
  'Forsendan er að x sé hverfandi miðað við C, svo Ka ≈ x² / C. Leystu x úr því.';

export type PHSlip = 'minus' | 'styrkur' | 'ln';

/**
 * A wrong pH in Æfa, from [H⁺] = `h`: the minus left out, [H⁺] typed in place
 * of its logarithm, or the natural logarithm in place of log₁₀.
 */
export function phSlip(value: number, h: number): PHSlip | null {
  if (!Number.isFinite(value)) return null;
  if (isRelativelyClose(value, h, SLIP_RELATIVE)) return 'styrkur';
  if (value < 0) return 'minus';
  if (isAbsolutelyClose(value, -Math.log(h), PH_TOLERANCE)) return 'ln';
  return null;
}

export const PH_SLIP_TEXT: Record<PHSlip, string> = {
  minus:
    'Svarið er neikvætt, svo mínusinn gleymdist: pH = −log₁₀[H⁺], og [H⁺] er minni en 1 svo lograrinn sjálfur er neikvæður.',
  styrkur: 'Þetta er [H⁺] sjálft. pH er −log₁₀ af þeirri tölu.',
  ln: 'Þetta er það sem náttúrulegi lograrinn (ln) gefur. pH notar log₁₀, sem er log-takkinn á reiknivélinni.',
};

export const PH_METHOD = 'x úr skrefi 1 er styrkur vetnisjóna, [H⁺], og pH = −log₁₀[H⁺].';

/** A number a known mistake produces at one problem, and what the mistake is. */
export interface Slip {
  /** The number the mistake gives. */
  value: number;
  /** Compared as the problem's own answer is: `absolute` for pH and pKa, else relative. */
  mode: 'absolute' | 'relative';
  /** What the mistake is. Never the answer. */
  text: string;
}

/** The slip a wrong answer is, if it is one of the problem's. The first that matches. */
export function matchSlip(value: number, slips: readonly Slip[]): Slip | null {
  if (!Number.isFinite(value)) return null;
  return (
    slips.find((slip) =>
      slip.mode === 'absolute'
        ? isAbsolutelyClose(value, slip.value, PH_TOLERANCE)
        : isRelativelyClose(value, slip.value, SLIP_RELATIVE)
    ) ?? null
  );
}
