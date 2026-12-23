import { describe, expect, it } from 'vitest';

import { molecules } from '../components/Level2';
import {
  bondNumber,
  explainName,
  nameHint,
  plain,
  readName,
  wrongParts,
  type NameAttempt,
} from '../utils/nameCheck';

/**
 * Stig 2 judges a name by its parts, built or typed alike (`utils/nameCheck.ts`): the carbons
 * of the chain, the kind of bond, the bond's number, a side group and its number. The first
 * verdict on a wrong name says which part to look at again and must stop short of the name.
 */

const byName = (name: string) => {
  const molecule = molecules.find((m) => m.correctName === name);
  if (!molecule) throw new Error(`no molecule ${name}`);
  return molecule;
};
const attempt = (fields: Partial<NameAttempt>): NameAttempt => ({
  carbons: null,
  type: null,
  position: null,
  branch: null,
  ...fields,
});

describe('reading a typed name', () => {
  it('reads every name in the level as right, as the key spells it', () => {
    for (const molecule of molecules) {
      const read = readName(molecule.correctName);
      expect(read, molecule.correctName).not.toBeNull();
      expect(wrongParts(molecule, read!), molecule.correctName).toEqual([]);
    }
  });

  it('does not mind capitals, accents, spaces or the kind of hyphen', () => {
    expect(plain('2-Metýl Própan')).toBe('2-metylpropan');
    for (const [typed, name] of [
      ['ETAN', 'etan'],
      ['butan', 'bútan'],
      ['Bút–1–en', 'bút-1-en'],
      ['  pent-2-yn ', 'pent-2-ýn'],
      ['2-metýl própan', '2-metýlprópan'],
      // The class's booklet sets a side group off with a hyphen.
      ['2-metýl-bútan', '2-metýlbútan'],
    ]) {
      expect(wrongParts(byName(name), readName(typed)!), typed).toEqual([]);
    }
  });

  it('takes the bond’s number before the ending, or in front, as the book writes it', () => {
    expect(readName('1-búten')).toEqual(readName('bút-1-en'));
    expect(readName('2-pentýn')).toEqual(readName('pent-2-ýn'));
    // Two numbers for one bond is not a name.
    expect(readName('1-bút-1-en')).toBeNull();
  });

  // Siggi, 2026-12-23: the game prints the number before the ending. A student who learnt
  // the book's form, the number in front, is still right when they type it.
  it('reads the book’s form of every numbered name in the level as right', () => {
    const numbered = molecules.filter((m) => /-\d-/.test(m.correctName));
    expect(numbered.map((m) => m.correctName)).toEqual([
      'bút-1-en',
      'bút-2-en',
      'bút-1-ýn',
      'pent-2-ýn',
      'pent-1-en',
    ]);
    for (const molecule of numbered) {
      const [stem, number, ending] = molecule.correctName.split('-');
      for (const typed of [`${number}-${stem}${ending}`, `${number}–${stem}${ending}`]) {
        expect(wrongParts(molecule, readName(typed)!), typed).toEqual([]);
      }
    }
  });

  it('reads a wrong name as a name, so that it can be told what is wrong with it', () => {
    expect(readName('própen')).toEqual(attempt({ carbons: 3, type: 'alkene' }));
    expect(readName('3-hexýn')).toEqual(attempt({ carbons: 6, type: 'alkyne', position: 3 }));
    expect(readName('3-etýlpentan')).toEqual(
      attempt({ carbons: 5, type: 'alkane', branch: { length: 2, position: 3 } })
    );
    expect(readName('metýlprópan')).toEqual(
      attempt({ carbons: 3, type: 'alkane', branch: { length: 1, position: null } })
    );
  });

  it('gives up on text that is not a name of this kind', () => {
    for (const text of ['', 'x', 'xyz', 'etanól', 'bút', 'an', '2-', 'etan!', 'eten etan']) {
      expect(readName(text), text).toBeNull();
    }
  });
});

describe('which parts of a name are wrong', () => {
  it('names each part by itself', () => {
    const butene = byName('bút-1-en');
    const right = { carbons: 4, type: 'alkene' as const, position: 1, branch: null };
    expect(wrongParts(butene, right)).toEqual([]);
    expect(wrongParts(butene, { ...right, carbons: 3 })).toEqual(['prefix']);
    expect(wrongParts(butene, { ...right, type: 'alkane' })).toEqual(['suffix']);
    expect(wrongParts(butene, { ...right, position: 2 })).toEqual(['position']);
    expect(wrongParts(butene, { ...right, position: null })).toEqual(['positionMissing']);
    expect(wrongParts(butene, { ...right, carbons: 5, type: 'alkyne' })).toEqual([
      'prefix',
      'suffix',
    ]);
  });

  it('wants no number where the bond has one place to be', () => {
    expect(bondNumber(byName('própen'))).toBeNull();
    expect(bondNumber(byName('etýn'))).toBeNull();
    expect(bondNumber(byName('hexan'))).toBeNull();
    expect(bondNumber(byName('pent-2-ýn'))).toBe(2);
    expect(wrongParts(byName('própen'), readName('próp-1-en')!)).toEqual(['positionExtra']);
    expect(wrongParts(byName('própen'), readName('1-própen')!)).toEqual(['positionExtra']);
  });

  it('tells a branch left out from one misplaced or misnamed', () => {
    const branched = byName('3-metýlpentan');
    expect(wrongParts(branched, readName('pentan')!)).toEqual(['branchMissing']);
    expect(wrongParts(branched, readName('2-metýlpentan')!)).toEqual(['branchPosition']);
    expect(wrongParts(branched, readName('3-etýlpentan')!)).toEqual(['branchName']);
    // The whole molecule counted as one chain: the prefix is wrong and the branch is missing.
    expect(wrongParts(branched, readName('hexan')!)).toEqual(['prefix', 'branchMissing']);
    expect(wrongParts(byName('bútan'), readName('2-metýlbútan')!)).toEqual(['branchExtra']);
  });
});

describe('the first verdict on a wrong name', () => {
  /** Wrong names a student might give for each molecule. */
  const WRONG = [
    'metan',
    'etan',
    'eten',
    'etýn',
    'própan',
    'própen',
    'bútan',
    'bút-2-en',
    '1-búten',
    'bút-1-ýn',
    'pentan',
    '2-penten',
    'pent-1-ýn',
    'hexan',
    '2-metýlpentan',
    '3-metýlbútan',
    '2-etýlprópan',
  ];

  it('says something about every wrong name, and never the name itself', () => {
    for (const molecule of molecules) {
      for (const typed of WRONG) {
        const read = readName(typed)!;
        if (wrongParts(molecule, read).length === 0) continue;
        const hint = nameHint(molecule, read);
        expect(hint.length, `${molecule.correctName} ← ${typed}`).toBeGreaterThan(20);
        expect(plain(hint), `${molecule.correctName} ← ${typed}`).not.toContain(
          plain(molecule.correctName)
        );
      }
    }
  });

  it('gives no count of carbons, no ending and no number', () => {
    for (const molecule of molecules) {
      for (const typed of WRONG) {
        const read = readName(typed)!;
        if (wrongParts(molecule, read).length === 0) continue;
        const hint = nameHint(molecule, read);
        expect(hint, `${molecule.correctName} ← ${typed}`).not.toMatch(/\d|-an\b|-en\b|-ýn\b/);
      }
    }
  });

  it('tells a branched molecule that the prefix counts the longest chain', () => {
    expect(nameHint(byName('2-metýlprópan'), readName('bútan')!)).toContain(
      'Forskeytið telur kolefnin í lengstu keðjunni, ekki öll kolefnin í sameindinni.'
    );
    expect(nameHint(byName('bútan'), readName('própan')!)).toContain(
      'Forskeytið ræðst af fjölda kolefna í keðjunni.'
    );
  });
});

describe('how a name is put together', () => {
  it('lists the parts in order, with the number only where the name has one', () => {
    expect(explainName(byName('etan'))).toBe('et (2 kolefni) + an (eintengi).');
    expect(explainName(byName('própýn'))).toBe('próp (3 kolefni) + ýn (þrítengi).');
    // In the order the name is written: bút-2-en.
    expect(explainName(byName('bút-2-en'))).toBe(
      'bút (4 kolefni) + staðsetningartala 2 + en (tvítengi).'
    );
    expect(explainName(byName('2-metýlbútan'))).toBe(
      'bút (4 kolefni) + an (eintengi) + metýlhópur á kolefni 2. Forskeytið telur kolefnin í lengstu keðjunni, 4, ekki öll 5 kolefnin í sameindinni.'
    );
  });
});
