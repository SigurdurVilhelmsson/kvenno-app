import { describe, expect, it } from 'vitest';

import { HVER_GEFUR_TITLE, MARKED_ITEMS, REASONS, reasonSlip } from '../data/hverGefur';
import {
  GIVERS,
  HYDROXIDE_MEETS_BROMOMETHANE,
  meet,
  PROTON_MEETS_ETHENE,
  SUBSTANCES,
  TAKERS,
} from '../data/kanna';
import { ARROW_TASKS, arrowsRight, arrowSlip } from '../data/orvar';
import * as scenes from '../data/scenes';
import {
  atomOf,
  bondKey,
  bondOf,
  bondsOn,
  chargeOf,
  gives,
  isOverfull,
  overfull,
  push,
  sameScene,
  type Arrow,
  type Scene,
  type Source,
} from '../engine/push';
import {
  alongArrow,
  away,
  boundsOf,
  CHARGE_REACH,
  drawArrows,
  pairAngles,
  partialAngle,
} from '../engine/sceneLayout';
import { atomInWords } from '../engine/sceneWords';

const total = (scene: Scene) => scene.atoms.reduce((sum, { id }) => sum + chargeOf(scene, id), 0);
const task = (id: string) => ARROW_TASKS.find((each) => each.id === id)!;
const ALL = Object.entries(scenes).filter(
  (entry): entry is [string, Scene] => typeof entry[1] === 'object'
);

describe('a curved arrow', () => {
  it('makes a bond from a lone pair, and the charge moves with it', () => {
    const { scene } = task('vatn');
    const after = push(scene, [{ from: { atom: 'O' }, to: 'C' }]);
    expect(bondOf(after, 'O-C').order).toBe(1);
    expect(atomOf(after, 'O').pairs).toBe(1);
    expect(chargeOf(scene, 'C')).toBe(1);
    expect(chargeOf(after, 'C')).toBe(0);
    expect(chargeOf(after, 'O')).toBe(1);
  });

  it('breaks a single bond and leaves the pair on the atom it points at', () => {
    const { scene } = task('rofnar');
    const after = push(scene, [{ from: { bond: 'C-Br' }, to: 'Br' }]);
    expect(after.bonds.map(bondKey)).not.toContain('C-Br');
    expect(chargeOf(after, 'Br')).toBe(-1);
    expect(chargeOf(after, 'C')).toBe(1);
  });

  it('takes one pair of a double bond and leaves the other', () => {
    const { scene } = task('propanon');
    const after = push(scene, [{ from: { bond: 'C-k' }, to: 'k' }]);
    expect(bondOf(after, 'C-k').order).toBe(1);
    expect(chargeOf(after, 'k')).toBe(-1);
  });

  it('carries out a wrong arrow too, and shows the atom that has too much round it', () => {
    const { scene } = task('jodmetan');
    const after = push(scene, [{ from: { atom: 'N' }, to: 'C' }]);
    expect(bondsOn(after, 'C')).toBe(5);
    expect(overfull(after).map(({ id }) => id)).toEqual(['C']);
  });

  it('moves nothing from an atom that has no pair', () => {
    const { scene } = task('vatn');
    expect(gives(scene, { atom: 'C' })).toBe(false);
    expect(push(scene, [{ from: { atom: 'C' }, to: 'O' }])).toEqual(scene);
  });

  it('moves electrons and never makes or loses one', () => {
    for (const { scene } of ARROW_TASKS) {
      const sources: Source[] = [
        ...scene.atoms.map(({ id }) => ({ atom: id })),
        ...scene.bonds.map((bond) => ({ bond: bondKey(bond) })),
      ];
      for (const from of sources) {
        for (const { id: to } of scene.atoms) {
          expect(total(push(scene, [{ from, to }]))).toBe(total(scene));
        }
      }
    }
  });
});

describe('every scene', () => {
  it.each(ALL)('%s is a Lewis formula: no atom has more than its shell holds', (_, scene) => {
    expect(overfull(scene)).toEqual([]);
    for (const { a, b } of scene.bonds) {
      expect(() => [atomOf(scene, a), atomOf(scene, b)]).not.toThrow();
    }
    // Every heavy atom but a cation's carbon has eight electrons round it.
    for (const { id, element, pairs } of scene.atoms) {
      if (element === 'H' || chargeOf(scene, id) > 0) continue;
      expect(2 * (pairs + bondsOn(scene, id)), `${element} ${id}`).toBe(8);
    }
  });

  it.each(ALL)('%s fits a narrow phone and keeps its atoms apart', (_, scene) => {
    expect(boundsOf(scene).width).toBeLessThanOrEqual(300);
    for (const one of scene.atoms) {
      for (const other of scene.atoms) {
        if (one === other) continue;
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThanOrEqual(40);
      }
    }
  });
});

describe('the arrow tasks', () => {
  it.each(ARROW_TASKS.map((each) => [each.id, each] as const))(
    '%s: its arrows give a sound Lewis formula with the same charge',
    (_, { scene, arrows, equation, after }) => {
      const made = push(scene, arrows);
      expect(arrows.every(({ from }) => gives(scene, from))).toBe(true);
      expect(overfull(made)).toEqual([]);
      expect(total(made)).toBe(total(scene));
      // The equation carries as many plus and minus signs on each side as the drawing does.
      const signs = (side: string) =>
        (side.match(/⁺/g)?.length ?? 0) - (side.match(/⁻/g)?.length ?? 0);
      const [left, right] = equation.split('→');
      expect(signs(left)).toBe(total(scene));
      expect(signs(right)).toBe(total(made));
      expect(boundsOf(scenes.moved(made, after)).width).toBeLessThanOrEqual(300);
    }
  );

  it('takes the arrows in either order', () => {
    for (const each of ARROW_TASKS) {
      expect(arrowsRight(each, [...each.arrows])).toBe(true);
      expect(arrowsRight(each, [...each.arrows].reverse())).toBe(true);
    }
  });

  it('refuses every other set of one or two arrows', () => {
    for (const each of ARROW_TASKS) {
      const { scene } = each;
      const sources: Source[] = [
        ...scene.atoms.map(({ id }) => ({ atom: id })),
        ...scene.bonds.map((bond) => ({ bond: bondKey(bond) })),
      ];
      const possible: Arrow[] = sources.flatMap((from) =>
        scene.atoms
          .filter(({ id }) => !('atom' in from && from.atom === id))
          .map(({ id }) => ({ from, to: id }))
      );
      const key = (arrows: readonly Arrow[]) =>
        arrows
          .map((arrow) => JSON.stringify(arrow))
          .sort()
          .join();
      const answer = key(each.arrows);
      const sets = [
        ...possible.map((arrow) => [arrow]),
        ...possible.flatMap((one) => possible.map((other) => [one, other])),
      ];
      const alsoRight = sets.filter((set) => arrowsRight(each, set) && key(set) !== answer);
      expect(alsoRight.map(key), each.id).toEqual([]);
    }
  });

  it('says what a wrong arrow does', () => {
    const said = (id: string, arrows: Arrow[]) => arrowSlip(task(id), arrows);
    expect(said('vatn', [{ from: { atom: 'C' }, to: 'O' }])).toMatch(/án ótengds pars: kolefni/);
    expect(said('jodmetan', [{ from: { atom: 'N' }, to: 'C' }])).toMatch(/kolefnið með fimm tengi/);
    expect(said('hcl', [{ from: { atom: 'O' }, to: 'H' }])).toMatch(/vetnið með tvö tengi/);
    expect(said('rofnar', [{ from: { bond: 'C-Br' }, to: 'C' }])).toMatch(
      /Brómið er nú jákvætt hlaðið/
    );
    expect(said('jodmetan', [{ from: { bond: 'C-I' }, to: 'I' }])).toMatch(/nýja tengið/);
    expect(said('vatn', [{ from: { atom: 'O' }, to: 'a' }])).toMatch(/fimm tengi/);
  });
});

describe('the marked atoms and bonds', () => {
  it('marks what the answer says is there', () => {
    expect(HVER_GEFUR_TITLE).toBeTruthy();
    for (const { id, scene, mark, answer } of MARKED_ITEMS) {
      if ('bond' in mark) {
        expect(answer, id).toBe('pi');
        expect(bondOf(scene, mark.bond).order).toBeGreaterThan(1);
        continue;
      }
      const charge = chargeOf(scene, mark.atom);
      const { pairs } = atomOf(scene, mark.atom);
      const expected = pairs > 0 ? 'par' : charge > 0 ? 'plus' : 'delta';
      expect(answer, id).toBe(expected);
    }
  });

  it('answers each wrong reason, and never with the right one', () => {
    for (const item of MARKED_ITEMS) {
      for (const { id } of REASONS) {
        if (id === item.answer) continue;
        const slip = reasonSlip(item, id);
        expect(slip.length).toBeGreaterThan(20);
        expect(slip).not.toBe(item.why);
      }
    }
  });
});

/** The atoms and the charge of a formula or of one side of an equation: `(CH₃)₃CNH₃⁺ + Br⁻`. */
function countOf(formula: string): { atoms: Record<string, number>; charge: number } {
  const digits = (text: string) =>
    Number([...text].map((sign) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(sign)).join('') || '1');
  const atoms: Record<string, number> = {};
  let charge = 0;
  for (const part of formula.split(' + ')) {
    charge += part.endsWith('⁺') ? 1 : part.endsWith('⁻') ? -1 : 0;
    const flat = part.replace(/\(([^)]*)\)([₀-₉]*)/g, (_, inside: string, times: string) =>
      inside.repeat(digits(times))
    );
    for (const [, element, times] of flat.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g))
      atoms[element] = (atoms[element] ?? 0) + digits(times);
  }
  return { atoms, charge };
}

/** The same count of what is drawn, one entry for each molecule or ion in the scene. */
function piecesOf(scene: Scene) {
  const piece = new Map(scene.atoms.map(({ id }) => [id, id]));
  for (const { a, b } of scene.bonds) {
    const [from, to] = [piece.get(a)!, piece.get(b)!];
    for (const [id, own] of piece) if (own === from) piece.set(id, to);
  }
  return [...new Set(piece.values())].map((own) => {
    const atoms: Record<string, number> = {};
    let charge = 0;
    for (const atom of scene.atoms.filter(({ id }) => piece.get(id) === own)) {
      atoms[atom.element] = (atoms[atom.element] ?? 0) + 1;
      if (atom.hydrogens) atoms.H = (atoms.H ?? 0) + atom.hydrogens;
      charge += chargeOf(scene, atom.id);
    }
    return { atoms, charge };
  });
}

const PAIRS = SUBSTANCES.flatMap((one, at) =>
  SUBSTANCES.slice(at + 1).map((other) => [one.id, other.id] as const)
);

describe('the meetings in Kanna', () => {
  it('each prediction starts its arrows where a pair is and overfills nothing', () => {
    for (const { scene, arrows } of [HYDROXIDE_MEETS_BROMOMETHANE, PROTON_MEETS_ETHENE]) {
      expect(gives(scene, arrows[0].from)).toBe(true);
      expect(overfull(push(scene, arrows))).toEqual([]);
    }
  });

  it('two react when one has a pair to give and the other takes it, and only then', () => {
    expect(PAIRS).toHaveLength(15);
    for (const [one, other] of PAIRS) {
      const givers = GIVERS.filter(({ id }) => id === one || id === other).length;
      const { equation, arrows } = meet(one, other);
      expect(equation !== undefined, `${one} ${other}`).toBe(givers === 1);
      expect(arrows.length > 0, `${one} ${other}`).toBe(givers === 1);
    }
    for (const { id } of SUBSTANCES)
      expect(PAIRS.filter((pair) => pair.includes(id) && meet(...pair).equation)).toHaveLength(3);
  });

  it('says of each what its arrows make', () => {
    for (const giver of GIVERS) {
      for (const taker of TAKERS) {
        const { scene, arrows, equation } = meet(giver.id, taker.id);
        const [before, after] = equation!.split(' → ');
        expect(piecesOf(scene)).toEqual(
          expect.arrayContaining(before.split(' + ').map((part) => countOf(part)))
        );
        expect(gives(scene, arrows[0].from)).toBe(true);
        const made = push(scene, arrows);
        expect(overfull(made)).toEqual([]);
        const products = after.split(' + ').map((part) => countOf(part));
        expect(piecesOf(made), equation).toHaveLength(products.length);
        expect(piecesOf(made), equation).toEqual(expect.arrayContaining(products));
      }
    }
  });

  it('draws each the same whichever is picked first, on a narrow phone', () => {
    for (const [one, other] of PAIRS) {
      const { scene, equation } = meet(one, other);
      if (equation) expect(meet(other, one)).toEqual(meet(one, other));
      // Two that do not react stand side by side and may be drawn a little smaller.
      expect(boundsOf(scene).width).toBeLessThan(equation ? 300 : 340);
      expect(new Set(scene.atoms.map(({ id }) => id)).size).toBe(scene.atoms.length);
    }
  });

  it('writes no δ+ under an arrow', () => {
    for (const { id } of GIVERS) {
      const { scene, arrows } = meet(id, 'vetnisbromid');
      const drawn = drawArrows(scene, arrows);
      const hydrogen = atomOf(scene, 'H');
      const at = away(hydrogen, partialAngle(scene, hydrogen, drawn), CHARGE_REACH);
      for (const { x, y } of drawn.flatMap(alongArrow))
        expect(Math.hypot(x - at.x, y - at.y)).toBeGreaterThan(14);
    }
  });
});

describe('the drawing', () => {
  it('sets lone pairs apart from bonds and from each other', () => {
    for (const [, scene] of ALL) {
      for (const atom of scene.atoms) {
        expect(pairAngles(scene, atom)).toHaveLength(atom.pairs);
      }
    }
  });

  it('draws an arrow from its pair to the edge of its atom', () => {
    const { scene, arrows } = task('jodmetan');
    const [first] = drawArrows(scene, arrows);
    const [n, c] = [atomOf(scene, 'N'), atomOf(scene, 'C')];
    expect(Math.hypot(first.start.x - n.x, first.start.y - n.y)).toBeCloseTo(20, 5);
    expect(Math.hypot(first.end.x - c.x, first.end.y - c.y)).toBeCloseTo(14, 5);
  });

  it('names an atom with what it carries', () => {
    const { scene } = task('hcl');
    expect(atomInWords(scene, 'O')).toBe(
      'Súrefni með einu vetni, neikvæð hleðsla, þrjú ótengd pör'
    );
    expect(isOverfull(scene, 'O')).toBe(false);
    expect(sameScene(scene, scenes.moved(scene, { O: [0, 0] }))).toBe(true);
  });
});
