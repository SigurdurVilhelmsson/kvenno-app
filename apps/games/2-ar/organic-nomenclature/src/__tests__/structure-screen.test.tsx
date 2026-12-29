// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { StructureScreen } from '../components/StructureScreen';
import {
  answer,
  ENDINGS,
  EXAMPLE_NAME,
  HINT,
  inWords,
  isRight,
  press as pressCarbon,
  reshape,
  slip,
  START,
  STRUCTURE_TITLE,
  STRUCTURES,
  targetName,
  TOOLS,
  whyRight,
} from '../data/structure-practice';
import { nameOf, PIECES, room, type Structure } from '../utils/structure';
import { press, setUpNamePlay } from './name-play';

/**
 * Frá nafni til byggingar, played through its real buttons: each molecule is built from the
 * structure the data holds, never from a list of presses typed in here.
 */

setUpNamePlay();
afterEach(cleanup);

/** Everything one press can make of a structure. */
const edits = (structure: Structure): Structure[] =>
  [
    ...TOOLS.flatMap(({ id }) =>
      Array.from({ length: structure.size }, (_, index) => pressCarbon(structure, id, index + 1))
    ),
    reshape(structure, { size: structure.size + 1 }),
    reshape(structure, { size: structure.size - 1 }),
    reshape(structure, { kind: structure.kind === 'ring' ? 'chain' : 'ring' }),
  ]
    .map((change) => change.structure)
    .filter((made) => made !== structure);

describe('the names', () => {
  it('are eight, all different, and none is the one the teaching page reads', () => {
    const names = STRUCTURES.map((_, index) => targetName(index));
    expect(names).toEqual([
      '3-etýl-2-metýlhexan',
      '1-ísóprópýl-3-metýlhringhexan',
      '4-metýlpent-2-en',
      '2-metoxýpentan',
      '3-metýlbútan-2-ól',
      '4-klórpentan-2-on',
      '3-metýlbútansýra',
      '2-metýlbútanamíð',
    ]);
    expect(names).not.toContain(EXAMPLE_NAME);
  });
  it('are written from the numbers in the data, so that the reason reads them as they stand', () => {
    for (const [index, { pieces, double }] of STRUCTURES.entries()) {
      const name = targetName(index);
      for (const { at, piece } of pieces) {
        const stem = { metyl: 'metýl', etyl: 'etýl', isopropyl: 'ísóprópýl', klor: 'klór' }[
          piece as string
        ];
        if (stem) expect(name).toContain(`${at}-${stem}`);
      }
      for (const at of double) expect(name).toContain(`-${at}-en`);
    }
  });
  it('need every ending the teaching page lists', () => {
    for (const { name } of ENDINGS)
      expect(STRUCTURES.some((_, index) => targetName(index).endsWith(name.slice(1)))).toBe(true);
  });
  it('are not named by the hint', () => {
    for (let index = 0; index < STRUCTURES.length; index++)
      expect(HINT).not.toContain(targetName(index));
    expect(HINT).not.toMatch(/\d/);
  });
});

describe('a press', () => {
  it('never gives a carbon a fifth bond, and says why', () => {
    for (const target of STRUCTURES)
      for (const made of edits(target))
        for (let at = 1; at <= made.size; at++) expect(room(made, at)).toBeGreaterThanOrEqual(0);
    const full = pressCarbon(START, 'oxo', 2).structure;
    const refused = pressCarbon(full, 'metyl', 2);
    expect(refused).toEqual({ structure: full, said: 'Kolefni 2 hefur ekki pláss fyrir CH₃.' });
  });
  it('takes off what it hung', () => {
    for (const { id } of TOOLS) {
      const once = pressCarbon(START, id, 2).structure;
      expect(once).not.toEqual(START);
      expect(pressCarbon(once, id, 2).structure).toEqual(START);
    }
  });
  it('has no bond to double after the last carbon of a chain', () => {
    expect(pressCarbon(START, 'double', 4).structure).toBe(START);
    const ring = reshape(START, { kind: 'ring' }).structure;
    expect(pressCarbon(ring, 'double', 4).structure.double).toEqual([4]);
  });
  it('drops what hung past the end of a shorter chain, and the bond that closed a ring', () => {
    const hung = pressCarbon(pressCarbon(START, 'klor', 4).structure, 'double', 3).structure;
    expect(reshape(hung, { size: 3 }).structure).toEqual({ ...START, size: 3 });
    const ring = reshape(START, { kind: 'ring' }).structure;
    const closed = pressCarbon(ring, 'double', 4).structure;
    expect(reshape(closed, { kind: 'chain' }).structure).toEqual(START);
    expect(reshape(closed, { size: 5 }).structure.double).toEqual([]);
  });
  it('leaves a chain a chain where its ends have no room to close', () => {
    const acid = pressCarbon(pressCarbon(START, 'oxo', 1).structure, 'hydroxy', 1).structure;
    const refused = reshape(acid, { kind: 'ring' });
    expect(refused.structure).toBe(acid);
    expect(refused.said).toContain('Kolefni 1');
  });
  it('keeps to three to seven carbons', () => {
    let small = START;
    for (let i = 0; i < 9; i++) small = reshape(small, { size: small.size - 1 }).structure;
    let large = START;
    for (let i = 0; i < 9; i++) large = reshape(large, { size: large.size + 1 }).structure;
    expect([small.size, large.size]).toEqual([3, 7]);
  });
});

describe('the verdict', () => {
  it('is wrong for everything one press away, unless it is the same molecule', () => {
    for (const target of STRUCTURES)
      for (const made of edits(target))
        if (isRight(made, target)) expect(nameOf(made)).toBe(nameOf(target));
        else expect(nameOf(made)).not.toBe(nameOf(target));
  });
  it('tells a wrong structure its own name, never what to build', () => {
    for (const target of STRUCTURES)
      for (const made of edits(target)) {
        if (isRight(made, target)) continue;
        const said = slip(made, target);
        const name = nameOf(made);
        if (name) expect(said).toContain(` ${name}.`);
        expect(said).not.toContain(` ${nameOf(target)}.`);
        expect(said).not.toContain(inWords(target));
        expect(said).not.toContain('undefined');
      }
  });
  it('reads the name, and says so where the carbons were counted another way', () => {
    const target = STRUCTURES[4];
    expect(whyRight(target, target)).toBe(
      'Nafnið segir: 4 kolefni í keðju, OH á kolefni 2, CH₃ á kolefni 3.'
    );
    const turned: Structure = {
      ...target,
      pieces: target.pieces.map(({ at, piece }) => ({ at: 5 - at, piece })),
    };
    expect(isRight(turned, target)).toBe(true);
    expect(whyRight(turned, target)).toMatch(/talið|taldir/);
  });
  it('does not call it another count when the pieces went on in another order', () => {
    const target = STRUCTURES[6];
    const made = { ...target, pieces: [...target.pieces].reverse() };
    expect(whyRight(made, target)).not.toMatch(/taldir/);
  });
  it('prints the answer in words', () => {
    expect(answer(START, STRUCTURES[2])).toBe(
      'Rétt svar: 5 kolefni í keðju, tvítengi milli kolefna 2 og 3, CH₃ á kolefni 4. Sameindin sem þú byggðir heitir bútan.'
    );
  });
});

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const carbon = (at: number) => tap(new RegExp(`^Kolefni ${at}\\.`));
const toolName = (piece: keyof typeof PIECES | 'double') => {
  const { label, spoken } = TOOLS.find(({ id }) => id === piece)!;
  return spoken ?? label;
};

/** Builds a structure from the chain of four an item starts on. */
function construct({ kind, size, double, pieces }: Structure) {
  if (kind === 'ring') tap('Hringur');
  for (let now = START.size; now < size; now++) tap('Bæta við kolefni');
  for (const at of double) {
    tap(toolName('double'));
    carbon(at);
  }
  for (const { at, piece } of pieces) {
    tap(toolName(piece));
    carbon(at);
  }
}
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent ?? '';
const status = () => screen.getByRole('status').textContent;

function open() {
  const onComplete = vi.fn();
  render(<StructureScreen onComplete={onComplete} onBack={vi.fn()} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(STRUCTURE_TITLE);
  press('Byrja');
  return onComplete;
}

describe('the screen', () => {
  it('teaches one name, then counts eight right answers built with its own buttons', () => {
    const onComplete = open();
    STRUCTURES.forEach((target, index) => {
      expect(document.querySelector('[data-target-name]')?.textContent).toBe(targetName(index));
      expect((screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(
        true
      );
      construct(target);
      press('Athuga');
      expect(verdict()).toMatch(/Rétt!/);
      expect(verdict()).toContain(inWords(target));
      press(/^(Næsta|Sjá niðurstöður)$/);
    });
    expect(onComplete.mock.calls).toEqual([[8, 8]]);
    expect(screen.getByText('8 af 8 rétt')).toBeTruthy();
    // A second run is the names alone.
    press('Æfa aftur');
    expect(screen.queryByRole('button', { name: 'Byrja' })).toBeNull();
    expect(document.querySelector('[data-target-name]')?.textContent).toBe(targetName(0));
  });

  it('keeps a wrong structure for the second try, and shows the right one after that', () => {
    const onComplete = open();
    STRUCTURES.forEach((target) => {
      tap('Bæta við kolefni');
      press('Athuga');
      expect(verdict()).toMatch(/Rangt/);
      expect(verdict()).toContain('Sameindin sem þú byggðir heitir pentan.');
      expect(verdict()).not.toMatch(/Rétt svar/);
      press('Reyna aftur');
      expect(screen.getByRole('group', { name: 'Teikning: 5 kolefni í keðju.' })).toBeTruthy();
      press('Athuga');
      expect(verdict()).toContain(`Rétt svar: ${inWords(target)}.`);
      expect(screen.getByRole('img', { name: `Teikning: ${inWords(target)}.` })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      press(/^(Næsta|Sjá niðurstöður)$/);
    });
    expect(onComplete.mock.calls).toEqual([[0, 8]]);
  });

  it('counts a right second try', () => {
    const onComplete = open();
    STRUCTURES.forEach((target, index) => {
      if (index === 0) {
        tap('Hringur');
        press('Athuga');
        press('Reyna aftur');
        tap('Keðja');
      }
      construct(target);
      press('Athuga');
      press(/^(Næsta|Sjá niðurstöður)$/);
    });
    expect(onComplete.mock.calls).toEqual([[8, 8]]);
  });

  it('says what every press did, and what a carbon carries', () => {
    open();
    expect(status()).toBe('Ýttu þar sem CH₃ á að vera.');
    carbon(2);
    expect(status()).toBe('CH₃ er á kolefni 2.');
    expect(screen.getByRole('button', { name: 'Kolefni 2. Á því: CH₃.' })).toBeTruthy();
    tap(toolName('double'));
    expect(status()).toBe('Ýttu þar sem tvítengið byrjar.');
    carbon(3);
    expect(status()).toBe('Tvítengi er milli kolefna 3 og 4.');
    expect(screen.getByRole('button', { name: 'Kolefni 3. Tvítengi við kolefni 4.' })).toBeTruthy();
    tap('Fjarlægja kolefni');
    expect(status()).toBe('Nú eru 3 kolefni í keðju.');
    tap('Fjarlægja kolefni');
    expect(status()).toBe('Kolefnin geta verið 3 til 7.');
  });

  it('locks the drawing under a verdict', () => {
    open();
    carbon(2);
    press('Athuga');
    expect(screen.queryByRole('button', { name: /^Kolefni/ })).toBeNull();
    for (const name of ['Keðja', 'Bæta við kolefni', 'Cl'])
      expect((screen.getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('opens a hint at no cost, and focus goes to it', () => {
    open();
    press('Vísbending');
    const hint = screen.getByRole('group', { name: 'Vísbending' });
    expect(hint.textContent).toBe(HINT);
    construct(STRUCTURES[0]);
    press('Athuga');
    expect(verdict()).toMatch(/Rétt!/);
    expect(verdict()).not.toMatch(/telst/);
  });
});
