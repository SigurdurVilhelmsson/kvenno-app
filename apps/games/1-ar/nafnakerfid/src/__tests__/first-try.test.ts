import { describe, expect, it } from 'vitest';

import { challenges, foldLetters, type NamingChallenge } from '../data/challenges';
import { MORPHEMES, segmentName, type Morpheme } from '../data/naming';
import { quizQuestions } from '../data/rules';
import { builderSlip } from '../utils/builderSlips';
import { buildablePool } from '../utils/nameParts';
import { nameSlip } from '../utils/nameSlips';

/**
 * A wrong first try gets `Reyna aftur`, so what it is told must leave the
 * answer to the student (`docs/game-ux-standard.md`): which rule the choice
 * breaks, never the name, the Roman numeral or the ion that is right. These
 * hold that for every sentence the three levels can print between the two
 * tries. (Frá nafni til formúlu's are held in `name-to-formula.test.tsx`.)
 */

describe('Stig 1: the reason under a wrong choice', () => {
  it.each(quizQuestions)('question $id has one for each wrong option, and only those', (q) => {
    const wrong = q.options.filter((_, i) => i !== q.correctIndex);
    expect(Object.keys(q.reasons).sort()).toEqual([...wrong].sort());
    for (const reason of Object.values(q.reasons)) expect(reason.trim().length).toBeGreaterThan(20);
  });

  it.each(quizQuestions)('question $id: no reason states the right option', (q) => {
    const right = q.options[q.correctIndex];
    // The whole option, and each long word of it: "-íð (klóríð)" must not be
    // told as "klóríð" either.
    const words = right
      .split(/[^\p{L}\p{N}()₀-₉]+/u)
      .map((w) => w.replace(/[()]/g, ''))
      .filter((w) => w.length >= 6);
    for (const reason of Object.values(q.reasons)) {
      const text = reason.toLowerCase();
      expect(text).not.toContain(right.toLowerCase());
      // A name or a formula is one word; a sentence is not told by one of its words.
      if (!right.includes(' ') || /^-/.test(right))
        for (const word of words)
          expect(text, `${q.id}: ${word}`).not.toContain(word.toLowerCase());
    }
  });
});

/** Wrong names a student might type for a compound: slips of every rule, and other compounds' names. */
function wrongNames(challenge: NamingChallenge): string[] {
  const name = challenge.correctName;
  const bare = name.replace(/\([IVX,]+\)/, '');
  const numerals = ['(I)', '(II)', '(III)', '(IV)'].filter(
    (n) => n !== `(${challenge.oxidationState})`
  );
  const metal = challenge.metal ?? '';
  const tail = bare.slice(metal.length);
  return [
    bare,
    ...numerals.map((n) => (metal ? `${metal}${n}${tail}` : `${bare}${n}`)),
    `Dí${name.toLowerCase()}`,
    `Mónó${name.toLowerCase()}`,
    metal ? `${metal}dí${tail}` : `${name}dí`,
    name.replace(/íð$/, 'at'),
    name.replace(/at$/, 'íð'),
    name.replace(/íð$/, ''),
    name.slice(0, -1),
    name.slice(1),
    `${name}x`,
    name.replace(/[aeiou]/, 'y'),
    name.split('').reverse().join(''),
    'x',
    ...challenges.filter((c) => c.id !== challenge.id).map((c) => c.correctName),
  ].filter((wrong) => foldLetters(wrong) !== foldLetters(name));
}

describe('Stig 2: what a wrong first name is told', () => {
  it.each(challenges)('$formula: never the name, nor the Roman numeral', (challenge) => {
    for (const wrong of wrongNames(challenge)) {
      const slip = nameSlip(challenge, wrong);
      expect(slip.trim().length, wrong).toBeGreaterThan(15);
      expect(foldLetters(slip), wrong).not.toContain(foldLetters(challenge.correctName));
      if (challenge.oxidationState)
        expect(slip, wrong).not.toContain(`(${challenge.oxidationState})`);
      // Nor either half of it: the anion's name is the question.
      const anion = challenge.nonmetal ?? challenge.polyatomicIon;
      if (anion) expect(slip.toLowerCase(), wrong).not.toContain(anion.toLowerCase());
    }
  });

  it('says what is missing where a rule decides it', () => {
    const iron = challenges.find((c) => c.type === 'ionic-variable')!;
    const bare = iron.correctName.replace(/\([IVX]+\)/, '');
    expect(nameSlip(iron, bare)).toMatch(/rómverska tölu í sviga/);

    const simple = challenges.find((c) => c.type === 'ionic-simple')!;
    expect(nameSlip(simple, `${simple.metal}(II)${simple.nonmetal}`)).toMatch(
      /alltaf sömu hleðslu/
    );
    expect(nameSlip(simple, `Dí${simple.correctName.toLowerCase()}`)).toMatch(/Grísk forskeyti/);

    // The ending right on the wrong element is not told to look at the ending.
    const kbr = challenges.find((c) => c.formula === 'KBr')!;
    expect(nameSlip(kbr, 'Kalíumklóríð')).toMatch(/endingin -íð líka.*hvaða málmleysingi/);
    expect(nameSlip(kbr, 'Kalíumbrómat')).toMatch(/endingu málmleysingjans/);

    const molecular = challenges.find((c) => c.type === 'molecular')!;
    expect(nameSlip(molecular, `Mónó${molecular.correctName.toLowerCase()}`)).toMatch(/mónó-/);
  });
});

type Part = Pick<Morpheme, 'text' | 'kind'>;

/** Wrong names built from parts: one dropped, two swapped, one replaced, one added. */
function wrongBuilds(target: Part[]): Part[][] {
  const builds: Part[][] = [];
  target.forEach((_, i) => builds.push(target.filter((_, j) => j !== i)));
  for (let i = 0; i + 1 < target.length; i++) {
    const swapped = [...target];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    builds.push(swapped);
  }
  builds.push([...target].reverse());
  for (const other of MORPHEMES) {
    target.forEach((part, i) => {
      if (other.text.toLowerCase() === part.text.toLowerCase()) return;
      builds.push(target.map((p, j) => (j === i ? other : p)));
    });
    builds.push([other, ...target], [...target, other]);
  }
  const key = (parts: Part[]) => parts.map((p) => p.text.toLowerCase()).join('');
  return builds.filter((b) => b.length > 0 && key(b) !== key(target));
}

describe('Stig 3: what a wrong first build is told', () => {
  const pool = buildablePool();

  it('covers the whole pool', () => {
    expect(pool.length).toBeGreaterThanOrEqual(50);
  });

  it.each(pool.map((c) => [c.formula, c] as const))(
    '%s: never the name, the numeral, the ion or the hydrate word',
    (_, compound) => {
      const target = segmentName(compound.name)!;
      const told = (kind: Morpheme['kind']) =>
        target.filter((p) => p.kind === kind).map((p) => p.text.trim().toLowerCase());
      const secrets = [...told('charge'), ...told('ion'), ...told('water')];
      for (const build of wrongBuilds(target)) {
        const slip = builderSlip(compound, build);
        const text = slip.toLowerCase();
        const label = build.map((p) => p.text).join('+');
        expect(slip.trim().length, label).toBeGreaterThan(15);
        expect(text, label).not.toContain(compound.name.toLowerCase());
        for (const secret of secrets) expect(text, `${label}: ${secret}`).not.toContain(secret);
      }
    }
  );

  it('names the rule broken, in the order a name is read', () => {
    const find = (formula: string) => pool.find((c) => c.formula === formula)!;
    const parts = (formula: string) => segmentName(find(formula).name)!;

    // The right parts in another order.
    expect(builderSlip(find('NaCl'), [...parts('NaCl')].reverse())).toMatch(/röðin ekki/);
    // A Roman numeral missing, and one that does not belong.
    const copper = pool.find((c) => segmentName(c.name)!.some((p) => p.kind === 'charge'))!;
    const withNumeral = segmentName(copper.name)!;
    expect(
      builderSlip(
        copper,
        withNumeral.filter((p) => p.kind !== 'charge')
      )
    ).toMatch(/fleiri en eina hleðslu/);
    const numeral = withNumeral.find((p) => p.kind === 'charge')!;
    expect(builderSlip(find('NaCl'), [parts('NaCl')[0], numeral, parts('NaCl')[1]])).toMatch(
      /á ekki við hér/
    );
    // A Greek prefix on an ionic compound.
    const prefix = MORPHEMES.find((m) => m.kind === 'prefix' && m.text === 'dí')!;
    expect(builderSlip(find('NaCl'), [prefix, ...parts('NaCl')])).toMatch(/Grísk forskeyti/);
  });
});
