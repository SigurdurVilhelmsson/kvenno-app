import type { Problem } from '../types';

/**
 * Why ΔS° has the sign it has, read off the problem's own equation as Formerki ΔS reads one
 * (`entropy-sign.ts`): the moles of gas first, and where there is no gas, the solid.
 *
 * The panel beside every problem used to say the same three things whatever the reaction:
 * `Lofttegundir myndast` stood beside C(s) + O₂(g) → CO₂(g), where the moles of gas are equal.
 */

interface Term {
  moles: number;
  phase: string;
}

/** One side of an equation: `2H₂O(l) + ½O₂(g)`. A substance with no state gets an empty one. */
function side(text: string): Term[] {
  return text.split(' + ').map((term) => {
    const lead = /^(½|\d+)/.exec(term.trim())?.[1];
    return {
      moles: lead === undefined ? 1 : lead === '½' ? 0.5 : Number(lead),
      phase: /\((s|l|g|aq)\)$/.exec(term.trim())?.[1] ?? '',
    };
  });
}

const gasIn = (terms: Term[]) =>
  terms.reduce((sum, { moles, phase }) => (phase === 'g' ? sum + moles : sum), 0);

/** Moles of gas before and after the arrow. */
export function gasBeforeAfter(reaction: string): [number, number] {
  const [before, after] = reaction.split(' → ');
  return [gasIn(side(before)), gasIn(side(after))];
}

export type EntropyReason =
  | 'gasUp'
  | 'gasDown'
  | 'gasEven'
  | 'solidGoes'
  | 'solidForms'
  /** Nothing in the equation tells: a table or a measurement has to. */
  | 'unread';

export function entropyReason(reaction: string): EntropyReason {
  const [before, after] = gasBeforeAfter(reaction);
  if (before + after > 0) {
    return after > before ? 'gasUp' : after < before ? 'gasDown' : 'gasEven';
  }
  const [left, right] = reaction
    .split(' → ')
    .map((text) => side(text).some(({ phase }) => phase === 's'));
  return left === right ? 'unread' : left ? 'solidGoes' : 'solidForms';
}

/** The reason in words. The change itself, up or down, is the panel's heading. */
export const REASON_TEXT: Record<EntropyReason, string> = {
  gasUp: 'Mólum af gasi fjölgar. Gas hefur miklu meiri óreiðu en vökvi og fast efni.',
  gasDown: 'Mólum af gasi fækkar. Gas hefur miklu meiri óreiðu en vökvi og fast efni.',
  gasEven:
    'Mól af gasi eru jafnmörg fyrir og eftir. Þá sést formerkið á ΔS° ekki á jöfnunni og er lesið úr töflu.',
  solidGoes: 'Fast efni bráðnar eða leysist upp, og agnirnar hreyfast frjálsar en áður.',
  solidForms: 'Fast efni myndast, og agnirnar eru bundnari en áður.',
  unread: 'Ekkert gas er í jöfnunni og formerkið á ΔS° sést ekki á henni. Gildið er mælt.',
};

export const reasonText = (problem: Problem): string =>
  problem.entropyNote ?? REASON_TEXT[entropyReason(problem.reaction)];
