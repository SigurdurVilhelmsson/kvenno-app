import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FRACTIONAL_PROBLEMS, MIXING_ROUNDS } from '../data/problems';
import { KANNA_SALTS, SALT_NOTES, saltBy } from '../data/salts';
import { molarSolubility } from '../engine/ksp';

/**
 * Prose that states a number must agree with the number the engine derives.
 *
 * Nothing in this game stores an answer — but the sentences beside the
 * problems do make claims about them, and two of those had drifted from
 * Appendix D.3. A SrCO₃ mixing problem's reveal once said `Ekkert botnfall
 * myndast.` (Q = 9,0 × 10⁻¹⁰ against Ksp = 9,3 × 10⁻¹⁰) and then, in the next
 * line, that Q lands just *above* Ksp. And SrCO₃'s Kanna note called its Ksp
 * nearly the same as silver carbonate's, which is 8,1 × 10⁻¹² — 115 times
 * smaller. Both read like a constant from another table.
 */

describe.each(MIXING_ROUNDS.map((problems, i) => [i + 1, problems] as const))(
  'the mixing problems of round %i say what the numbers say',
  (round, MIXING_PROBLEMS) => {
    const saying = (words: RegExp) => {
      const found = MIXING_PROBLEMS.filter((p) => words.test(p.context));
      expect(found, String(words)).toHaveLength(1);
      return found[0];
    };

    it('none states how Q compares with Ksp: the screen works that out', () => {
      for (const p of MIXING_PROBLEMS) expect(p.context, p.id).not.toMatch(/-falt|sinnum Ksp/);
    });

    it('the thinner solutions are a hundred times thinner than those of problem 1', () => {
      const first = MIXING_PROBLEMS[0];
      const thinner = saying(/Sömu efni og í dæmi 1 en hundrað sinnum þynnri lausnir/);
      expect(thinner.formula).toBe(first.formula);
      expect(first.cation.concentration / thinner.cation.concentration).toBeCloseTo(100, 9);
      expect(first.anion.concentration / thinner.anion.concentration).toBeCloseTo(100, 9);
      expect(thinner.precipitates).toBe(false);
    });

    it('a mixture said to go cloudy does, and one said to halve both does', () => {
      expect(saying(/verður strax skýjuð/).precipitates).toBe(true);
      const halved = saying(/styrkur beggja jóna helmingast/);
      expect(halved.diluted.cation / halved.cation.concentration).toBeCloseTo(0.5, 12);
      expect(halved.diluted.anion / halved.anion.concentration).toBeCloseTo(0.5, 12);
    });

    it('the shares named are what the unequal volumes give', () => {
      const [words, ba, so4] = (
        [
          [/\[Ba²⁺\] verður fjórðungur .* \[SO₄²⁻\] þrír fjórðu/, 0.25, 0.75],
          [/\[Ba²⁺\] verður fjórir fimmtu .* \[SO₄²⁻\] aðeins fimmtungur/, 0.8, 0.2],
        ] as const
      )[round - 1];
      const p = saying(words);
      expect(p.diluted.cation / p.cation.concentration).toBeCloseTo(ba, 12);
      expect(p.diluted.anion / p.anion.concentration).toBeCloseTo(so4, 12);
    });

    it('the close call is close, and the ion said to be squared is', () => {
      const close = saying(/munar svo litlu/).ratio;
      expect(Math.max(close, 1 / close)).toBeLessThan(1.5);
      const squared = saying(/Hlutfallið er 1:2, svo \[F⁻\] fer í annað veldi/);
      expect(saltBy(squared.formula)).toMatchObject({ x: 1, y: 2, anion: 'F⁻' });
    });
  }
);

describe('the salt notes say what the constants say', () => {
  const note = (formula: string) => SALT_NOTES.get(saltBy(formula).formula)!.context!;
  const s = (formula: string) => molarSolubility(saltBy(formula));
  const ksp = (formula: string) => saltBy(formula).ksp;

  it('the three silver halides go down in the order their notes give', () => {
    expect(note('AgBr')).toContain('torleystara en AgCl og Ksp er líka lægra');
    expect(s('AgBr')).toBeLessThan(s('AgCl'));
    expect(ksp('AgBr')).toBeLessThan(ksp('AgCl'));
    expect(note('AgI')).toContain('torleystast af AgCl, AgBr og AgI');
    expect(s('AgI')).toBeLessThan(s('AgBr'));
  });

  it('two salts of one ratio follow Ksp, and two of different ratios need not', () => {
    for (const [formula, other] of [
      ['PbF₂', 'CaF₂'],
      ['Ag₂CO₃', 'Ag₂CrO₄'],
    ]) {
      expect(note(formula)).toContain(`eins og í ${other}`);
      expect(note(formula)).toContain('það saltið sem hefur hærra Ksp leysist betur');
      expect(saltBy(formula)).toMatchObject({ x: saltBy(other).x, y: saltBy(other).y });
      expect(ksp(formula) > ksp(other)).toBe(s(formula) > s(other));
    }
    expect(note('Ag₂CrO₄')).toContain('við AgCl: Ksp er lægra, en samt leysist meira af því');
    expect(ksp('Ag₂CrO₄')).toBeLessThan(ksp('AgCl'));
    expect(s('Ag₂CrO₄')).toBeGreaterThan(s('AgCl'));
  });

  it('every ratio a note gives is the salt’s own', () => {
    let checked = 0;
    for (const salt of KANNA_SALTS) {
      const ratio = note(salt.formula).match(/(\d):(\d)/);
      if (!ratio) continue;
      checked++;
      expect([salt.x, salt.y], salt.formula).toEqual([Number(ratio[1]), Number(ratio[2])]);
    }
    expect(checked).toBeGreaterThan(2);
  });
});

describe('Part 1 points at a game that exists', () => {
  it('names the Le Chatelier game by its card on the Year 3 page', () => {
    const src = join(__dirname, '..');
    const app = readFileSync(join(src, 'App.tsx'), 'utf8');
    const chain = app
      .slice(app.indexOf('Námsleiðin:'))
      .split('</div>')[0]
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .split('→')
      .map((node) => node.replace('Námsleiðin:', '').trim());
    expect(chain).toContain('Hliðrun jafnvægis');

    const skilja = readFileSync(join(src, 'components/SkiljaScreen.tsx'), 'utf8').replace(
      /\s+/g,
      ' '
    );
    // Since 2026-12-29 the sentence names the game as a student knows it, by its card on the
    // Year 3 page (`Hliðrun jafnvægis`), where it used to give the node's label in the line above.
    const named = skilja.match(/sams konar dæmi í viðfangsefninu ([^.]+)\./);
    expect(named).not.toBeNull();
    const hub = readFileSync(join(src, '../../../../landing/src/pages/GamesHub.tsx'), 'utf8');
    expect(hub).toContain(`title: '${named![1].trim()}',`);
    expect(hub).toMatch(/title: 'Hliðrun jafnvægis',[\s\S]{0,200}slug: 'equilibrium-shifter'/);
  });
});

describe('the Mohr problem names its indicator by the glossary term', () => {
  it('uses ordabok.md’s word for indicator', () => {
    // It said `ábendir`, which is in neither ordabok.md nor the textbook
    // corpus (zero hits); the glossary's word is read here, not restated.
    const ordabok = readFileSync(
      join(__dirname, '../../../../../../packages/shared/i18n/ordabok.md'),
      'utf8'
    );
    const term = ordabok.match(/^indicator;(.+)$/m)?.[1].trim();
    expect(term).toBeTruthy();
    const mohr = FRACTIONAL_PROBLEMS.find((p) => p.id === 'mohr')!;
    expect(mohr.context).toContain(term!);
  });
});

describe('the barium meal is safe because the salt is insoluble', () => {
  it('every sentence that calls something toxic names the barium ion', () => {
    // The menu said barium sulfate is a toxic substance — the one thing it is
    // not, and the reason it can be swallowed. The ion is toxic; the salt
    // releases too little of it to matter, which is what Ksp says.
    const src = join(__dirname, '..');
    const files = [
      join(src, 'App.tsx'),
      ...readdirSync(join(src, 'components')).map((f) => join(src, 'components', f)),
      ...readdirSync(join(src, 'data')).map((f) => join(src, 'data', f)),
    ];
    let checked = 0;
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ');
      for (const sentence of text.split(/(?<=[.!?])\s/)) {
        if (!/eitr/i.test(sentence)) continue;
        checked++;
        expect(sentence, file).toMatch(/baríumjón/i);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
