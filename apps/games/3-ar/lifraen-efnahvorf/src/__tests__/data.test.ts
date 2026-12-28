import { describe, expect, it } from 'vitest';

import { parseSmiles } from '@shared/engine/molecule';

import { MARKED_ITEMS, REASONS, reasonSlip } from '../data/hverGefur';
import { bromide, PATH_ITEMS, RATES } from '../data/leidir';
import { productOf, rightSwap, SWAP_ITEMS, swapRight, swapSlip, whyOf } from '../data/skipti';
import { atomOf, bondOf, chargeOf, type Scene, type Source } from '../engine/push';
import { moleculeOf } from '../engine/substitute';

describe('Kjarnsækin og rafsækin efni', () => {
  /** What the drawing itself says a place does with a pair, by the rules the page teaches. */
  const read = (scene: Scene, mark: Source): string => {
    if ('bond' in mark) return bondOf(scene, mark.bond)!.order > 1 ? 'pi' : 'none';
    if (chargeOf(scene, mark.atom) > 0) return 'plus';
    if (atomOf(scene, mark.atom).pairs > 0) return 'par';
    const beside = scene.bonds
      .filter(({ a, b }) => a === mark.atom || b === mark.atom)
      .map(({ a, b }) => atomOf(scene, a === mark.atom ? b : a).element);
    const pulls = beside.some((element) => ['O', 'N', 'F', 'Cl', 'Br', 'I'].includes(element));
    return pulls ? 'delta' : 'none';
  };

  it.each(MARKED_ITEMS.map((item) => [item.id, item] as const))(
    'the answer to %s follows from its drawing',
    (_, item) => expect(read(item.scene, item.mark)).toBe(item.answer)
  );

  it('poses every reason, and says something about each wrong one', () => {
    expect(new Set(MARKED_ITEMS.map(({ answer }) => answer)).size).toBe(REASONS.length);
    for (const item of MARKED_ITEMS) {
      for (const { id } of REASONS.filter((reason) => reason.id !== item.answer)) {
        expect(reasonSlip(item, id).length, `${item.id} ${id}`).toBeGreaterThan(20);
      }
    }
  });
});

describe('Kjarnsækin skiptihvörf', () => {
  it('makes the products the class names, and leaves the right thing over', () => {
    const made = Object.fromEntries(
      SWAP_ITEMS.map((item) => {
        const { name, rest } = productOf(item);
        return [item.id, `${name} + ${rest}`];
      })
    );
    expect(made).toEqual({
      brombutan: 'bútan-1-ól + Br⁻',
      klorpropan: 'própan-1-amín + HCl',
      klorpentan: 'pentan-2-ól + HCl',
      etansyra: 'própýletanat + H₂O',
      jodetan: 'N-metýletanamín + HI',
      metanol: 'metýlbútanat + H₂O',
      propansyra: 'N-metýlprópanamíð + H₂O',
      metylamin: '3-metýlbútanamíð + H₂O',
    });
  });

  it.each(SWAP_ITEMS.map((item) => [item.id, item] as const))(
    '%s takes one pair of marks and explains every other',
    (_, item) => {
      const mols = item.reactants.map((each) => ('smiles' in each ? moleculeOf(each) : null));
      const bonds = mols.flatMap(
        (mol, side) => mol?.bonds.map((_b, bond) => ({ side, bond })) ?? []
      );
      const atoms = mols.flatMap((mol, side) =>
        mol ? mol.atoms.map((_a, atom) => ({ side, atom })) : [{ side, atom: 0 }]
      );
      const pairs = bonds.flatMap((breaks) => atoms.map((attacks) => ({ breaks, attacks })));
      expect(pairs.filter((marks) => swapRight(item, marks))).toEqual([rightSwap(item)]);
      const { name } = productOf(item);
      for (const marks of pairs.filter((each) => !swapRight(item, each))) {
        const said = swapSlip(item, marks);
        expect(said.length).toBeGreaterThan(20);
        expect(said).not.toContain(name);
      }
      expect(whyOf(item)).toContain(name);
    }
  );
});

describe('SN1 og SN2', () => {
  it('has one right answer to each item, and no first verdict that prints it', () => {
    for (const item of PATH_ITEMS) {
      const right = item.options.filter(({ correct }) => correct);
      expect(right, item.id).toHaveLength(1);
      for (const { why, correct } of item.options) {
        if (!correct) expect(why, item.id).not.toContain(right[0].text);
      }
      expect(item.hint, item.id).not.toContain(right[0].text);
    }
  });

  it('counts the carbons on the carbon with the bromine as the drawing has them', () => {
    const { smiles, options } = PATH_ITEMS.find(({ id }) => id === 'stig')!;
    const mol = parseSmiles(smiles!);
    const bromine = mol.atoms.find(({ element }) => element === 'Br')!.id;
    const on = (atom: number) =>
      mol.bonds
        .filter(({ a, b }) => a === atom || b === atom)
        .map(({ a, b }) => (a === atom ? b : a));
    const carbons = on(on(bromine)[0]).filter((id) => mol.atoms[id].element === 'C').length;
    expect(options.find(({ correct }) => correct)!.text).toBe(`${carbons}°`);
  });

  it('lets one rate fall and the other rise with each CH₃ group', () => {
    const measured = (key: 'sn1' | 'sn2') => RATES.map((rate) => rate[key] ?? 0);
    const falls = measured('sn2');
    const rises = measured('sn1');
    for (let i = 1; i < RATES.length; i++) {
      expect(falls[i]).toBeLessThan(falls[i - 1]);
      expect(rises[i]).toBeGreaterThan(rises[i - 1]);
      const groups = bromide(RATES[i].groups).atoms.filter(
        ({ hydrogens, drawn }) => hydrogens === 3 && !drawn
      );
      expect(groups).toHaveLength(RATES[i].groups);
    }
  });
});
