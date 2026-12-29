import { describe, expect, it } from 'vitest';

import { hydrogensOn, parseSmiles } from '@shared/engine/molecule';

import { ADD_ITEMS, addProduct, addRight, addSlip, ALKENES, DEGREES } from '../data/alagning';
import {
  NEW_GROUPS,
  NITRATIONS,
  productsOf,
  RING_ITEMS,
  ringRight,
  ringSlip,
} from '../data/bensen';
import { KIND_NAMES, kindSlip, MIXED, type Kind, type ProductStep } from '../data/blandad';
import { MARKED_ITEMS, REASONS, reasonSlip } from '../data/hverGefur';
import { bromide, PATH_ITEMS, RATES } from '../data/leidir';
import {
  GLASS_PREDICTION,
  GLASSES,
  kindOf,
  LADDER,
  REDOX_ITEMS,
  redoxOptions,
} from '../data/redox';
import { productOf, rightSwap, SWAP_ITEMS, swapRight, swapSlip, whyOf } from '../data/skipti';
import { RADICAL_ITEMS } from '../data/stakeindir';
import { alkeneEnds, hydrogenGoesTo } from '../engine/addition';
import { atomOf, bondOf, chargeOf, type Scene, type Source } from '../engine/push';
import { meet } from '../engine/radicals';
import { countBonds, treated } from '../engine/redox';
import { groupsOn, landsOn, ringOfSix, sends } from '../engine/ring';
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

describe('Hvörf á bensenhring', () => {
  it('sends each group where the measured shares say most of the product went', () => {
    for (const { group, smiles, share } of NITRATIONS) {
      const mol = parseSmiles(smiles);
      const [{ atom }] = groupsOn(mol);
      expect(share.orto + share.meta + share.para, group).toBe(100);
      expect(sends(mol, atom), group).toBe(share.meta > 50 ? 'meta' : 'orto-para');
    }
  });

  it('makes these products', () => {
    const made = Object.fromEntries(
      RING_ITEMS.map((item) => [item.id, productsOf(item).map(({ name }) => name)])
    );
    expect(made).toEqual({
      'toluen-cl': ['1-klór-2-metýlbensen', '1-klór-4-metýlbensen'],
      'nitro-cl': ['1-klór-3-nítróbensen'],
      'brom-nitro': ['1-bróm-2-nítróbensen', '1-bróm-4-nítróbensen'],
      'syra-nitro': ['3-nítróbensósýra'],
      'metoxy-metyl': expect.any(Array),
      'aldehyd-br': ['3-brómbensaldehýð'],
      'metyl-nitro-br': ['2-bróm-1-metýl-4-nítróbensen'],
      'metyl-nitro-nitro': expect.any(Array),
    });
  });

  it('never puts CH₃ on a ring with a group that sends to meta, which does not work', () => {
    for (const item of [...RING_ITEMS, ...mixedOf('ring')]) {
      const mol = parseSmiles(item.smiles);
      if (item.adds === 'CH₃')
        expect(groupsOn(mol).map(({ atom }) => sends(mol, atom))).not.toContain('meta');
    }
  });

  it('explains a wrong group and wrong places, and does not say the places', () => {
    for (const item of RING_ITEMS) {
      const right = landsOn(parseSmiles(item.smiles));
      const free = ringOfSix(parseSmiles(item.smiles)).filter((at) => !right.includes(at));
      for (const group of NEW_GROUPS) {
        for (const places of [right, free.slice(0, 1), right.slice(0, 1)]) {
          if (ringRight(item, { group, places })) continue;
          expect(ringSlip(item, { group, places })).not.toMatch(/meta|ortó|para/);
        }
      }
    }
  });
});

describe('Álagningarhvörf', () => {
  it('makes these products', () => {
    const made = Object.fromEntries(ADD_ITEMS.map((item) => [item.id, addProduct(item).name]));
    expect(made).toEqual({
      butenhcl: '2-klórbútan',
      'metylpropen-hi': '2-joð-2-metýlprópan',
      'penten-vatn': 'pentan-2-ól',
      'hringur-hbr': '1-bróm-1-metýlhringpentan',
      'metylbuten-vatn': '2-metýlbútan-2-ól',
      'metylpenten-hbr': '2-bróm-4-metýlpentan',
      'hringpenten-hcl': 'klórhringpentan',
    });
  });

  it('takes the carbon with more hydrogens, as Markovnikov’s rule has it', () => {
    for (const { smiles } of [...ADD_ITEMS, ...ALKENES.map((line) => ({ smiles: line }))]) {
      const mol = parseSmiles(smiles);
      const most = Math.max(...alkeneEnds(mol).map((end) => hydrogensOn(mol, end)));
      expect(
        hydrogenGoesTo(mol).map((end) => hydrogensOn(mol, end)),
        smiles
      ).toEqual(hydrogenGoesTo(mol).map(() => most));
    }
  });

  it('never names the product in a first verdict', () => {
    for (const item of ADD_ITEMS) {
      for (const { id } of parseSmiles(item.smiles).atoms) {
        for (const degree of DEGREES) {
          const answer = { hydrogen: id, degree };
          if (!addRight(item, answer)) {
            expect(addSlip(item, answer)).not.toContain(addProduct(item).name);
          }
        }
      }
    }
  });
});

describe('Oxun og afoxun', () => {
  const ALL = [...REDOX_ITEMS, ...mixedOf('redox')];

  it('makes these products', () => {
    const made = Object.fromEntries(
      ALL.map((item) => {
        const right = redoxOptions(item).find((option) => option.right)!;
        return [item.id, `${kindOf(item)}: ${right.name}`];
      })
    );
    expect(made).toEqual({
      'mildur-oxari': 'oxun: própanal',
      'butanol-sterkur': 'oxun: bútansýra',
      'pentanol-2': 'oxun: pentan-2-on',
      'thridja-stigs': 'hvorugt: Ekkert hvarf',
      'hringur-afoxun': 'afoxun: hringhexanól',
      'syra-afoxun': 'afoxun: 2-metýlprópan-1-ól',
      'hexen-vetni': 'afoxun: hexan',
      'aldehyd-sterkur': 'oxun: 3-metýlbútansýra',
      'b-pentanol': 'oxun: pentan-3-on',
      'b-butanon': 'afoxun: bútan-2-ól',
    });
  });

  it('gives a reason for each wrong option, and four options of different names', () => {
    for (const item of ALL) {
      const options = redoxOptions(item);
      const right = options.find((option) => option.right)!;
      expect(new Set(options.map(({ name }) => name)).size, item.id).toBe(4);
      for (const { why, right: isRight } of options) {
        if (isRight) continue;
        expect(why!.length, item.id).toBeGreaterThan(20);
        expect(why, item.id).not.toContain(right.name);
      }
    }
  });

  it('adds one bond to O and takes one to H at each rung of the ladder', () => {
    const counts = LADDER.map(({ smiles, carbon }) => countBonds(parseSmiles(smiles), carbon));
    expect(counts).toEqual([
      { oxygen: 0, hydrogen: 3 },
      { oxygen: 1, hydrogen: 2 },
      { oxygen: 2, hydrogen: 1 },
      { oxygen: 3, hydrogen: 0 },
    ]);
  });

  it('leaves the glass orange where the prediction says so', () => {
    const still = GLASSES.filter(({ smiles }) => !treated(parseSmiles(smiles), 'strong'));
    expect(still.map(({ degree }) => degree)).toEqual([GLASS_PREDICTION.outcome]);
  });
});

describe('Stakeindir og fjölliður', () => {
  it('has one right answer to each item, and no first verdict or hint that prints it', () => {
    for (const item of [...RADICAL_ITEMS, ...mixedOf('choice')]) {
      const right = item.options.filter(({ correct }) => correct);
      expect(right, item.id).toHaveLength(1);
      for (const { why, correct } of item.options) {
        if (!correct) expect(why, item.id).not.toContain(right[0].text);
      }
      expect(item.hint, item.id).not.toContain(right[0].text);
    }
  });

  it('writes a balanced equation for every meeting, and ends only where two radicals meet', () => {
    /** The atoms of a formula written with subscripts: `2 CH₃•`. */
    const atoms = (side: string) => {
      const count: Record<string, number> = {};
      for (const term of side.split(' + ')) {
        for (const [, element, digits] of term.matchAll(/(Cl|C|H)([₂-₉]?)/g)) {
          const n = digits ? '₀₁₂₃₄₅₆₇₈₉'.indexOf(digits) : 1;
          count[element] = (count[element] ?? 0) + n;
        }
      }
      return count;
    };
    for (const radical of ['Cl•', 'CH₃•'] as const) {
      for (const partner of ['CH₄', 'Cl₂', 'stakeind'] as const) {
        const { equation, next, kind } = meet(radical, partner);
        const [before, after] = equation.split(' → ');
        expect(atoms(after), equation).toEqual(atoms(before));
        expect(next === null).toBe(partner === 'stakeind');
        expect(kind === 'lok').toBe(partner === 'stakeind');
        expect(after.includes('•')).toBe(next !== null);
      }
    }
  });
});

describe('Hvað myndast?', () => {
  it('has every kind of reaction, and never the same one twice in a row', () => {
    const kinds = MIXED.map(({ kind }) => kind);
    expect(new Set(kinds).size).toBe(Object.keys(KIND_NAMES).length);
    kinds.forEach((kind, i) => expect(kind).not.toBe(kinds[i - 1]));
  });

  it('poses no reaction a section has already posed', () => {
    const posed = [...SWAP_ITEMS, ...RING_ITEMS, ...ADD_ITEMS, ...REDOX_ITEMS].map(whatGoesIn);
    for (const { id, product } of MIXED) {
      if (product.by !== 'choice') expect(posed, id).not.toContain(whatGoesIn(product.item));
    }
  });

  it('says of each wrong kind what it needs, and does not name the right one', () => {
    for (const reaction of MIXED) {
      for (const chosen of Object.keys(KIND_NAMES) as Kind[]) {
        if (chosen === reaction.kind) continue;
        const said = kindSlip(reaction, chosen);
        expect(said.length).toBeGreaterThan(20);
        expect(said).not.toContain(KIND_NAMES[reaction.kind]);
      }
    }
  });
});

/** The items of one kind that the mixed practice poses. */
function mixedOf<By extends ProductStep['by']>(by: By) {
  return MIXED.flatMap(({ product }) =>
    product.by === by ? [product.item as Extract<ProductStep, { by: By }>['item']] : []
  );
}
/** An item without its id: what is put together. */
function whatGoesIn(item: object): string {
  const { id: _, decoys: __, makes: ___, ...rest } = item as Record<string, unknown>;
  return JSON.stringify(rest);
}
