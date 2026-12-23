// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  RATIO,
  WRONG,
  button,
  entryAlert,
  field,
  onward,
  openLevel2,
  openLevel3,
  panelText,
  panels,
  pick,
  playDirection,
  playLevel2,
  playLevel3,
  playMasses,
  playMoles,
  playRatio,
  position,
  press,
  stepHeading,
  truth2,
  truth3,
  type,
  typed,
  wrongDirection,
} from './play';
import Level2 from '../components/Level2';
import Level3 from '../components/Level3';
import { NOT_COUNTED } from '../components/StepPractice';
import { LEVEL2_PUZZLES, LEVEL3_PUZZLES } from '../data';
import { RATIO_METHOD, RATIO_SLIP_TEXT } from '../engine/slips';

/**
 * The practice loop of Stig 2 and Stig 3, as `docs/game-ux-standard.md` gives it.
 *
 * Each puzzle is three steps, and a step is worked from the one before. So a
 * step other than the last must stand before the next opens: a wrong answer
 * has "Reyna aftur" and no way on, and a second wrong answer prints the answer
 * and opens the next step. The last step has the loop's own row. A first wrong
 * verdict never gives the answer, a right second try counts, and a puzzle
 * counts when every step was right before its answer was printed.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const comma = (n: number, dp: number) => n.toFixed(dp).replace('.', ',');

describe('Stig 2 and Stig 3 open on a teaching page', () => {
  it('shows the steps before asking for them, and starts on "Byrja"', () => {
    for (const [Level, heading] of [
      [Level2, 'Frá pH til massa'],
      [Level3, 'Frá massa til rúmmála'],
    ] as const) {
      const onBack = vi.fn();
      render(<Level onComplete={() => {}} onBack={onBack} />);
      const title = screen.getByRole('heading', { level: 2 });
      expect(title.textContent).toBe(heading);
      expect(document.activeElement).toBe(title);
      expect(document.body.textContent).toContain('Skrefin þrjú:');
      expect(document.querySelector('input')).toBeNull();
      expect(button('Athuga')).toBeNull();
      // The bar counts puzzles, and none is open yet.
      expect(position()).toBe('');
      press('← Til baka');
      expect(onBack).toHaveBeenCalledTimes(1);
      press('Byrja');
      expect(stepHeading()).toMatch(/^Skref 1 af 3/);
      expect(position()).toBe('1/5');
      cleanup();
    }
  });
});

describe('Stig 2, the direction', () => {
  it('tells a wrong first try what to compare, and offers only Reyna aftur', () => {
    const puzzle = openLevel2();
    const { direction, problem } = truth2(puzzle);
    pick(wrongDirection(direction));
    press('Athuga');
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain(comma(problem.targetPH, 2));
    expect(panelText()).toContain(comma(problem.pKa, 2));
    expect(panelText()).not.toMatch(/hærra en|lægra en|jafnt pKa/);
    expect(button('Reyna aftur')).toBeTruthy();
    // The ratio is worked from the direction, so there is no way on yet.
    expect(button('Næsta')).toBeNull();
    expect(button('Athuga')).toBeNull();
    expect(stepHeading()).toMatch(/^Skref 1 af 3/);
  });

  it('centres each option on its own label, not through the option', () => {
    // The shared option sets its own text to the left, and in the stylesheet that rule comes
    // after the centring one, so a centring class on the option itself does nothing. A browser
    // check (the desktop comparison of PR 260) found the words at the left edge that way.
    openLevel2();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(radio.className).not.toMatch(/\btext-center\b/);
      expect(radio.querySelector('.text-center')?.textContent).toBe(radio.textContent);
    }
  });

  it('clears the choice for the second try', () => {
    const puzzle = openLevel2();
    pick(wrongDirection(truth2(puzzle).direction));
    press('Athuga');
    press('Reyna aftur');
    expect(panels()).toBe(0);
    expect(
      screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')
    ).toBe(true);
    expect((button('Athuga') as HTMLButtonElement).disabled).toBe(true);
  });

  it('opens the ratio under the verdict once it is right', () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    expect(panelText()).toContain('Rétt!');
    expect(stepHeading()).toMatch(/^Skref 2 af 3/);
    expect(panels()).toBe(1);
  });

  it('prints the answer on a second wrong try and opens the ratio', () => {
    const puzzle = openLevel2();
    const { problem } = truth2(puzzle);
    playDirection(puzzle, 'twice');
    expect(panelText()).toContain('Rangt');
    expect(panelText()).toContain('Rétt svar:');
    expect(panelText()).toContain(`markmiðs-pH (${comma(problem.targetPH, 2)}) er`);
    expect(stepHeading()).toMatch(/^Skref 2 af 3/);
  });

  it('compares with "en" whichever way the pH lies, and without it where they are equal', () => {
    for (let i = 0; i < LEVEL2_PUZZLES.length; i += 1) {
      const puzzle = openLevel2(i);
      playDirection(puzzle);
      const text = document.body.textContent ?? '';
      const { direction } = truth2(puzzle);
      if (direction === 'Jafnt') expect(text).toMatch(/er jafnt pKa \(/);
      else
        expect(text).toMatch(direction === 'Hærra' ? /er hærra en pKa \(/ : /er lægra en pKa \(/);
      cleanup();
    }
  });
});

describe('Stig 2, the ratio', () => {
  it('names the mistake a wrong first try makes, without the ratio', () => {
    const puzzle = openLevel2();
    const { ratio } = truth2(puzzle);
    playDirection(puzzle);
    type(RATIO, typed(1 / ratio));
    press('Athuga');
    expect(panelText()).toContain(RATIO_SLIP_TEXT.ofugt);
    expect(panelText()).not.toContain(comma(ratio, 2));
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeNull();
  });

  it('keeps what was typed for the second try, and a right second try stands', () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    type(RATIO, WRONG);
    press('Athuga');
    expect(panelText()).toContain(RATIO_METHOD);
    expect(field(RATIO).disabled).toBe(true);
    press('Reyna aftur');
    expect(field(RATIO).value).toBe(WRONG);
    expect(field(RATIO).disabled).toBe(false);
    type(RATIO, typed(truth2(puzzle).ratio));
    press('Athuga');
    expect(panelText()).toContain('Rétt!');
    expect(stepHeading()).toMatch(/^Skref 3 af 3/);
  });

  it('asks again for an entry it cannot read, and takes no try for it', () => {
    const puzzle = openLevel2();
    playDirection(puzzle);
    press('Athuga');
    expect(entryAlert()).toContain('Sláðu hlutfallið inn');
    for (const entry of ['abc', '0', '-2']) {
      type(RATIO, entry);
      press('Athuga');
      expect(entryAlert().length, entry).toBeGreaterThan(0);
      expect(button('Reyna aftur'), entry).toBeNull();
    }
    // Still the first try: a wrong number now has its second try ahead of it.
    type(RATIO, WRONG);
    press('Athuga');
    expect(entryAlert()).toBe('');
    expect(button('Reyna aftur')).toBeTruthy();
    expect(panelText()).not.toContain('Rétt svar:');
  });

  it('prints the ratio on a second wrong try, and the masses are worked from it', () => {
    const puzzle = openLevel2();
    const { ratio } = truth2(puzzle);
    playDirection(puzzle);
    playRatio(ratio, 'twice');
    expect(panelText()).toContain(`Rétt svar: [Basi]/[Sýra] =`);
    expect(panelText()).toContain(comma(ratio, 2));
    expect(stepHeading()).toMatch(/^Skref 3 af 3/);
  });
});

describe('Stig 2, the masses', () => {
  it('offers a second try and a way on after a wrong first try, without the masses', () => {
    const puzzle = openLevel2();
    const t = truth2(puzzle);
    playDirection(puzzle);
    playRatio(t.ratio);
    type('Sýrumassi', typed(t.acidMoles));
    type('Basamassi', typed(t.baseMoles));
    press('Athuga');
    expect(panelText()).toContain('Þetta eru mólin.');
    expect(panelText()).not.toContain(comma(t.acidMass, 2));
    expect(panelText()).not.toContain(comma(t.baseMass, 2));
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();
  });

  it('prints the masses and the working on a second wrong try', () => {
    const puzzle = openLevel2();
    const t = truth2(puzzle);
    playDirection(puzzle);
    playRatio(t.ratio);
    playMasses(puzzle, 'twice');
    expect(panelText()).toContain('Rétt svar:');
    expect(panelText()).toContain(`${comma(t.acidMass, 2)} g`);
    expect(document.body.textContent).toContain('Útreikningur:');
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).toBeTruthy();
  });

  it('shows one verdict panel at a time, and the earlier steps as lines', () => {
    const puzzle = openLevel2();
    playLevel2(puzzle);
    expect(panels()).toBe(1);
    expect(document.querySelectorAll('[data-step-done]')).toHaveLength(2);
  });

  it('moves from the first mass to the second on Enter, and checks from the second', () => {
    const puzzle = openLevel2();
    const t = truth2(puzzle);
    playDirection(puzzle);
    playRatio(t.ratio);
    type('Sýrumassi', typed(t.acidMass));
    fireEvent.keyDown(field('Sýrumassi'), { key: 'Enter' });
    expect(document.activeElement).toBe(field('Basamassi'));
    expect(panels()).toBe(1); // still the ratio's verdict
    type('Basamassi', typed(t.baseMass));
    fireEvent.keyDown(field('Basamassi'), { key: 'Enter' });
    expect(panelText()).toContain('Rétt!');
    expect(button('Næsta')).toBeTruthy();
  });
});

describe('Stig 2, the count', () => {
  const run = (how: Parameters<typeof playLevel2>[1][]) => {
    const onResult = vi.fn();
    openLevel2(0, onResult);
    LEVEL2_PUZZLES.forEach((puzzle, i) => {
      playLevel2(puzzle, how[i] ?? {});
      onward();
    });
    return onResult;
  };

  it('counts a puzzle whose every step was right, on a first or a second try', () => {
    const onResult = run([{ direction: 'second' }, { ratio: 'second' }, { masses: 'second' }]);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(5, 5);
    expect(document.querySelector('[data-result]')?.textContent).toBe('5 af 5 rétt');
  });

  it('does not count a puzzle one of whose answers was printed', () => {
    const onResult = run([{ direction: 'twice' }, { ratio: 'twice' }, { masses: 'twice' }]);
    expect(onResult).toHaveBeenCalledWith(2, 5);
    expect(document.querySelector('[data-result]')?.textContent).toBe('2 af 5 rétt');
  });

  it('says so under a right last step whose puzzle does not count', () => {
    const puzzle = openLevel2();
    playLevel2(puzzle, { ratio: 'twice' });
    expect(panelText()).toContain('Rétt!');
    expect(panelText()).toContain(NOT_COUNTED);
    cleanup();
    playLevel2(openLevel2());
    expect(panelText()).not.toContain(NOT_COUNTED);
  });

  it('counts a puzzle once however fast the last check is tapped twice', () => {
    const onResult = vi.fn();
    const puzzle = openLevel2(0, onResult);
    const t = truth2(puzzle);
    playDirection(puzzle);
    playRatio(t.ratio);
    type('Sýrumassi', typed(t.acidMass));
    type('Basamassi', typed(t.baseMass));
    const check = button('Athuga')!;
    fireEvent.click(check);
    fireEvent.click(check);
    onward();
    expect(position()).toBe('2/5');
    for (const rest of LEVEL2_PUZZLES.slice(1)) {
      playLevel2(rest, { masses: 'twice' });
      onward();
    }
    expect(onResult).toHaveBeenCalledWith(1, 5);
  });

  it('never shows a position past the last puzzle, and runs again from the first', () => {
    openLevel2(LEVEL2_PUZZLES.length - 1);
    expect(position()).toBe('5/5');
    playLevel2(LEVEL2_PUZZLES[LEVEL2_PUZZLES.length - 1]);
    expect(button('Næsta')).toBeNull();
    press('Sjá niðurstöður');
    expect(document.body.textContent).not.toMatch(/6\s*\/\s*5/);
    press('Æfa aftur');
    expect(position()).toBe('1/5');
    expect(stepHeading()).toMatch(/^Skref 1 af 3/);
  });
});

describe('Stig 3', () => {
  it('gates the ratio and the moles, and gives the volumes the loop row', () => {
    const puzzle = openLevel3();
    const t = truth3(puzzle);
    expect(stepHeading()).toMatch(/^Skref 1 af 3/);
    type(RATIO, WRONG);
    press('Athuga');
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeNull();
    press('Reyna aftur');
    type(RATIO, typed(t.ratio));
    press('Athuga');
    expect(stepHeading()).toMatch(/^Skref 2 af 3/);

    // The moles swapped: named, without either of them.
    type('Mól sýru', typed(t.baseMoles, 6));
    type('Mól basa', typed(t.acidMoles, 6));
    press('Athuga');
    expect(panelText()).toContain('Mólin hafa víxlast.');
    expect(button('Næsta')).toBeNull();
    press('Reyna aftur');
    playMoles(puzzle);
    expect(stepHeading()).toMatch(/^Skref 3 af 3/);

    type('Rúmmál sýru', typed(t.acidVolume / 1000, 6));
    type('Rúmmál basa', typed(t.baseVolume / 1000, 6));
    press('Athuga');
    expect(panelText()).toContain('Þetta eru rúmmálin í lítrum.');
    expect(panelText()).not.toContain(comma(t.acidVolume, 2));
    expect(button('Reyna aftur')).toBeTruthy();
    expect(button('Næsta')).toBeTruthy();
  });

  it('prints the moles with their working on a second wrong try', () => {
    const puzzle = openLevel3();
    const t = truth3(puzzle);
    playRatio(t.ratio);
    playMoles(puzzle, 'twice');
    expect(panelText()).toContain('Rétt svar:');
    expect(document.body.textContent).toMatch(/Mól sýru = [\d,]+ \/ \(1 \+ [\d,]+\) = [\d,]+ mól/);
    expect(stepHeading()).toMatch(/^Skref 3 af 3/);
  });

  it('prints a worked solution whose arithmetic holds, on every puzzle', () => {
    openLevel3();
    for (const puzzle of LEVEL3_PUZZLES) {
      playLevel3(puzzle);
      const text = document.body.textContent ?? '';
      const lines = [...text.matchAll(/(\d+,\d+) mól \/ (\d+(?:,\d+)?) M = (\d+,\d+) mL/g)];
      expect(lines, `puzzle ${puzzle.id}`).toHaveLength(2);
      for (const [, mol, conc, ml] of lines) {
        const n = Number(mol.replace(',', '.'));
        const c = Number(conc.replace(',', '.'));
        const printed = Number(ml.replace(',', '.'));
        // Each side as printed (the moles to three figures), so within half a per cent.
        expect(Math.abs(printed - (n / c) * 1000) / printed).toBeLessThan(0.005);
      }
      const water = text.match(/Vatn: (\d+) − (\d+,\d+) − (\d+,\d+) ≈ (\d+,\d+) mL/);
      expect(water, `puzzle ${puzzle.id}`).not.toBeNull();
      const [total, acid, base, rest] = water!.slice(1).map((v) => Number(v.replace(',', '.')));
      expect(rest).toBeCloseTo(total - acid - base, 1);
      onward();
    }
  });

  it('counts as Stig 2 does', () => {
    const onResult = vi.fn();
    openLevel3(0, onResult);
    const how: Parameters<typeof playLevel3>[1][] = [
      { ratio: 'second' },
      { moles: 'twice' },
      { volumes: 'second' },
      { volumes: 'twice' },
      {},
    ];
    LEVEL3_PUZZLES.forEach((puzzle, i) => {
      playLevel3(puzzle, how[i]);
      onward();
    });
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(3, 5);
    expect(document.querySelector('[data-result]')?.textContent).toBe('3 af 5 rétt');
  });
});

describe('Stig 2 flask comparison', () => {
  // Until 2026-10-23 the panel showed the unbuffered flask at pH 2,0 without saying that
  // 0,01 mól of strong acid had gone into 1 L of each (mobile-pass decision 119).
  it('says what was added to the two flasks', () => {
    openLevel2();
    expect(
      screen.getAllByText('Eftir að 0,01 mól af sterkri sýru er bætt við 1 L').length
    ).toBeGreaterThan(0);
  });
});
