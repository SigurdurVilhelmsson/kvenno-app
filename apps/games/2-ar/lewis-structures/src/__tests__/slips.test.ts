import { describe, expect, it } from 'vitest';

import { challenges } from '../data/level1';
import { countSlip, totals } from '../utils/slips';

/**
 * What Stig 1 says under `Rangt` on a first wrong try (`utils/slips.ts`).
 *
 * A first wrong try is told what is wrong with the answer given and keeps the right one
 * back for the second try (docs/game-ux-standard.md). The sentence is worked out from the
 * number typed, so two things have to hold for every number a student could type: the
 * sentence is true of that number, and it does not print the answer.
 */

const typed = challenges.filter((challenge) => !challenge.options);
const byMolecule = (molecule: string) => challenges.find((c) => c.molecule === molecule)!;
const bySymbol = (symbol: string) => challenges.find((c) => c.element?.symbol === symbol)!;

/** `number` standing alone in `text`, not as part of a longer number. */
const states = (text: string, number: number) =>
  new RegExp(`(?<![\\d,.])${number}(?![\\d])`).test(text);

describe('a first wrong try is never told the answer', () => {
  it.each(typed.map((challenge) => [challenge.title, challenge] as const))(
    '%s: no sentence prints the count asked for',
    (_title, challenge) => {
      for (let value = 0; value <= 60; value++) {
        if (value === challenge.correctAnswer) continue;
        const sentence = countSlip(challenge, value);
        expect(sentence.length, `${value}`).toBeGreaterThan(20);
        expect(states(sentence, challenge.correctAnswer), `${value}: ${sentence}`).toBe(false);
        expect(sentence).not.toContain('Rétt svar');
      }
    }
  );

  it('covers all seven typed questions', () => {
    expect(typed).toHaveLength(7);
  });
});

describe('a slip is named only when the number given is that slip', () => {
  it('the group number, on an atom', () => {
    const carbon = bySymbol('C');
    expect(countSlip(carbon, 14)).toContain('14 er flokksnúmerið');
    for (const other of [3, 5, 6, 12, 15]) {
      expect(countSlip(carbon, other)).not.toContain('er flokksnúmerið');
    }
  });

  it('the atomic number, on an atom', () => {
    const carbon = bySymbol('C');
    expect(countSlip(carbon, 6)).toContain('6 er sætistalan');
    expect(countSlip(carbon, 6)).toContain('C-atóm');
    expect(countSlip(carbon, 5)).not.toContain('sætistalan');
    // Chlorine's group and atomic number are both 17: the sentence about the group is the
    // one that leads to the answer, and it is true.
    const chlorine = bySymbol('Cl');
    expect(chlorine.element).toMatchObject({ group: 17, atomicNumber: 17 });
    expect(countSlip(chlorine, 17)).toContain('17 er flokksnúmerið');
  });

  it('each element counted once, every electron, and the atoms, on a molecule', () => {
    const cases: [string, { once: number; all: number; atoms: number }][] = [
      ['H₂O', { once: 7, all: 10, atoms: 3 }],
      ['NH₃', { once: 6, all: 10, atoms: 4 }],
      ['CO₂', { once: 10, all: 22, atoms: 3 }],
    ];
    for (const [molecule, slip] of cases) {
      const challenge = byMolecule(molecule);
      expect(totals(challenge), molecule).toMatchObject(slip);
      expect(countSlip(challenge, slip.once)).toContain('ef hvert frumefni er talið einu sinni');
      expect(countSlip(challenge, slip.all)).toContain(`fjöldi allra rafeinda í ${molecule}`);
      expect(countSlip(challenge, slip.atoms)).toContain(`fjöldi atóma í ${molecule}`);
      // Any other number gets the method, with no slip named.
      const plain = countSlip(challenge, 59);
      expect(plain).toMatch(/^Leggðu saman gildisrafeindir allra atómanna/);
      expect(plain).not.toContain('jón');
    }
  });

  it('the charge left out, and taken the wrong way, on an ion', () => {
    const hydroxide = byMolecule('OH⁻');
    expect(totals(hydroxide)).toMatchObject({ answer: 8, neutral: 7, wrongSign: 6 });
    expect(countSlip(hydroxide, 7)).toContain('ef hleðslan er ekki talin með');
    const wrongWay = countSlip(hydroxide, 6);
    expect(wrongWay).toContain('ef rafeind er dregin frá vegna hleðslunnar');
    expect(wrongWay).toContain('Neikvæð hleðsla');
    // Counting O and H once each is the right count here, so it is no slip to name.
    expect(totals(hydroxide).once).toBe(totals(hydroxide).answer);
    // Any other number is reminded that it is an ion.
    expect(countSlip(hydroxide, 59)).toContain('OH⁻ er jón, svo hleðslan breytir fjöldanum.');
  });

  it('the electrons the atom has, and the eight it aims for, on what an atom lacks', () => {
    const lacks = challenges.find((challenge) => challenge.has !== undefined)!;
    expect(lacks.has).toBe(7);
    expect(countSlip(lacks, 7)).toContain('7 er fjöldinn sem atómið hefur');
    expect(countSlip(lacks, 8)).toContain('8 er fjöldinn sem áttureglan miðar við');
    expect(countSlip(lacks, 2)).toContain('Berðu það saman við gildisrafeindirnar');
  });
});
