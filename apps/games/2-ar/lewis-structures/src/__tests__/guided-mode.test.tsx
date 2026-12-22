// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { LewisGuidedMode } from '../components/LewisGuidedMode';

/**
 * Level 2's walkthrough, played through its real buttons.
 *
 * Three defects, all found on H₂O, the molecule it walked through at the time:
 *  - A wrong answer had no way forward. The input vanished, and only a correct
 *    answer ever showed the next step, so the only exit was skipping the whole
 *    walkthrough — and reopening it started again from step 1.
 *  - Step 4 checked only the total number of pairs, which the button already
 *    fixes by staying disabled until every electron is placed. Both pairs on H
 *    passed as right, and step 5 then showed that H as full.
 *  - `parseInt(v) || null` read a typed 0 as an empty field.
 *
 * Since 2026-12-22 it speaks the words every game does (docs/game-ux-standard.md):
 * `Athuga` where a step has an answer, `Áfram` to the next step, `Reyna aftur` after a
 * wrong answer, and `Byrja` at its end. The verdict is the shared panel, and the field
 * stays on screen under it, closed, with what was typed.
 *
 * Queries are scoped to the rendered container, since the suite runs with retries.
 */

const WATER_ATOMS = [
  { symbol: 'O', valenceElectrons: 6, position: 'central' as const },
  { symbol: 'H', valenceElectrons: 1, position: 'surrounding' as const },
  { symbol: 'H', valenceElectrons: 1, position: 'surrounding' as const },
];

/** PCl₃, the molecule Stig 2 walks through: its three Cl share one counter. */
const PCL3 = {
  molecule: 'PCl₃',
  atoms: [
    { symbol: 'P', valenceElectrons: 5, position: 'central' as const },
    { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' as const },
    { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' as const },
    { symbol: 'Cl', valenceElectrons: 7, position: 'surrounding' as const },
  ],
  totalElectrons: 26,
};

const WATER = { molecule: 'H₂O', atoms: WATER_ATOMS, totalElectrons: 8 };

function renderGuide(of: typeof WATER = WATER) {
  const onComplete = vi.fn();
  const rendered = render(
    <LewisGuidedMode
      molecule={of.molecule}
      atoms={of.atoms}
      totalElectrons={of.totalElectrons}
      onComplete={onComplete}
    />
  );
  const { container } = rendered;
  const ui = within(container);
  const input = () => container.querySelector('input') as HTMLInputElement | null;
  const type = (value: string) => fireEvent.change(input()!, { target: { value } });
  const click = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  /** "+ Par" / "− Par" buttons in screen order: the central atom's card first, then H. */
  const pairButtons = (glyph: '+' | '−') =>
    [...container.querySelectorAll('button')].filter((b) => b.textContent === `${glyph} Par`);
  /** The verdict panel: `Rétt!` or `Rangt`, and the reason under it. */
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  return { ui, container, input, type, click, pairButtons, verdict, onComplete };
}

/** Answer steps 1–3 correctly and land on step 4, the distribution. */
function reachDistribution(g: ReturnType<typeof renderGuide>) {
  g.type('8');
  g.click('Athuga');
  g.click('Áfram');
  // Step 2 shows the central atom and asks nothing: Áfram goes straight on.
  g.click('Áfram');
  g.type('2');
  g.click('Athuga');
  g.click('Áfram');
  expect(g.ui.getByText('Dreifa eftirstandandi rafeindum')).toBeTruthy();
}

afterEach(cleanup);

// A button that appears where another stood ignores a press for 400 ms; these tests press
// at once.
clockPastNextGuard();

describe('a wrong answer can be tried again', () => {
  it('offers "Reyna aftur" on a wrong count, and the step can then be passed', () => {
    const g = renderGuide();
    g.type('7');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rangt');
    // A worked example is followed to its end: no way on past a wrong step.
    expect(g.ui.queryByRole('button', { name: 'Áfram' })).toBeNull();
    // The first miss is told how to count, not the count.
    expect(g.verdict()).toContain('Leggðu saman gildisrafeindir allra atóma');
    expect(g.verdict()).not.toContain('Rétt svar');
    // The field stays, closed, with what was typed.
    expect(g.input()!.disabled).toBe(true);
    expect(g.input()!.value).toBe('7');

    g.click('Reyna aftur');
    expect(g.input()!.disabled).toBe(false);
    expect(g.input()!.value).toBe('7');
    g.type('8');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt!');
    expect(g.verdict()).toContain('1 × 6 + 2 × 1 = 8 gildisrafeindir.');
    expect(g.ui.getByRole('button', { name: 'Áfram' })).toBeTruthy();
  });

  it('prints the count after a second miss', () => {
    const g = renderGuide();
    g.type('7');
    g.click('Athuga');
    g.click('Reyna aftur');
    g.type('9');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt svar: 8');
    expect(g.ui.queryByRole('button', { name: 'Áfram' })).toBeNull();
    g.click('Reyna aftur');
    g.type('8');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt!');
  });

  // "Reyna aftur" unmounts with the feedback, so focus fell to <body> with it
  // (design P3.5). It now goes back to the step's field.
  it('"Reyna aftur" returns focus to the field, not <body>', () => {
    const g = renderGuide();
    g.type('7');
    g.click('Athuga');
    const retry = g.ui.getByRole('button', { name: 'Reyna aftur' });
    retry.focus();
    fireEvent.click(retry);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(g.input());
  });

  it('offers "Reyna aftur" on a wrong bond count too', () => {
    const g = renderGuide();
    g.type('8');
    g.click('Athuga');
    g.click('Áfram');
    g.click('Áfram');
    g.type('3');
    g.click('Athuga');
    expect(g.verdict()).toContain('Eitt eintengi liggur frá miðatóminu til hvers ytra atóms.');
    g.click('Reyna aftur');
    g.type('2');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt!');
    expect(g.verdict()).toContain('2 eintengi nota 4 rafeindir.');
  });
});

describe('the walkthrough speaks the words every game does', () => {
  it('goes from Athuga and Áfram to Byrja, and only Byrja leaves it', () => {
    const g = renderGuide();
    reachDistribution(g);
    const [oPlus] = g.pairButtons('+');
    fireEvent.click(oPlus);
    fireEvent.click(oPlus);
    g.click('Athuga');
    g.click('Áfram');
    // Step 5 checks the octets and asks nothing.
    expect(g.ui.getByText('Athugun á áttureglunni:')).toBeTruthy();
    g.click('Áfram');
    expect(g.onComplete).not.toHaveBeenCalled();
    g.click('Byrja');
    expect(g.onComplete).toHaveBeenCalledOnce();
    // None of the old labels is left.
    expect(g.container.textContent).not.toMatch(/Næsta skref|Ég skil|Athugað - áfram|dreifingu/);
  });

  it('ignores Enter and a second check while a verdict shows', () => {
    const g = renderGuide();
    g.type('7');
    fireEvent.keyDown(g.input()!, { key: 'Enter' });
    expect(g.verdict()).toContain('Rangt');
    // Athuga has left with the check; Enter in the closed field does nothing more.
    expect(g.ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
    fireEvent.keyDown(g.input()!, { key: 'Enter' });
    expect(g.verdict()).not.toContain('Rétt svar');
  });
});

describe('a typed 0 is an answer', () => {
  it('enables "Athuga" for 0, and grades it', () => {
    const g = renderGuide();
    g.type('0');
    const check = g.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
    // Before the fix `parseInt('0') || null` made this null, so the button stayed disabled.
    expect(check.disabled).toBe(false);
    fireEvent.click(check);
    expect(g.verdict()).toContain('Rangt');
  });

  it('still treats an empty field as no answer', () => {
    const g = renderGuide();
    g.type('');
    expect((g.ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('step 4 prints the distribution in the unit its counters count in', () => {
  it('gives the three Cl their nine pairs as a total, and the share of each', () => {
    const g = renderGuide(PCL3);
    g.type('26');
    g.click('Athuga');
    g.click('Áfram');
    g.click('Áfram');
    g.type('3');
    g.click('Athuga');
    g.click('Áfram');

    // All ten pairs on the three Cl: every electron placed, and P left with six.
    const [, clPlus] = g.pairButtons('+');
    for (let i = 0; i < 10; i++) fireEvent.click(clPlus);
    g.click('Athuga');
    expect(g.verdict()).toContain('Rangt');
    expect(g.verdict()).not.toContain('Rétt dreifing');
    g.click('Reyna aftur');
    g.click('Athuga');
    // The card reads "Cl (ytri, 3 atóm)" and counts the group's pairs, so the answer does too.
    expect(g.verdict()).toContain(
      'Rétt dreifing: P (miðatóm) 1 par, Cl 9 pör alls (3 á hvert atóm)'
    );
  });
});

describe('step 4 checks where the pairs went, not only how many', () => {
  it('rejects both pairs on H, says where they belong, and lets the student move them', () => {
    const g = renderGuide();
    reachDistribution(g);

    const [, hPlus] = g.pairButtons('+');
    fireEvent.click(hPlus);
    fireEvent.click(hPlus);
    g.click('Athuga');

    // Before the fix: right — the total of 2 pairs was all it compared.
    expect(g.verdict()).toContain('Rangt');
    // The first miss is told the order to place them in, and not where they go.
    expect(g.verdict()).toContain('H fær engin');
    expect(g.verdict()).not.toContain('Rétt dreifing');
    // The pairs stay where they were put, to be moved.
    g.click('Reyna aftur');
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt dreifing: O (miðatóm) 2 pör, H 0 pör');

    g.click('Reyna aftur');
    const [, hMinus] = g.pairButtons('−');
    fireEvent.click(hMinus);
    fireEvent.click(hMinus);
    const [oPlus] = g.pairButtons('+');
    fireEvent.click(oPlus);
    fireEvent.click(oPlus);
    g.click('Athuga');
    expect(g.verdict()).toContain('Rétt!');

    // Step 5 then shows each H full at 2 electrons, and O at 8, in teal: green and red
    // belong to the verdict panel.
    g.click('Áfram');
    const full = [...g.container.querySelectorAll('.font-bold.text-teal-700')]
      .map((el) => el.textContent)
      .filter((t) => t?.endsWith('rafeindir'));
    expect(full).toEqual(['8 rafeindir', '2 rafeindir', '2 rafeindir']);
  });

  it('also rejects a pair split between O and H', () => {
    const g = renderGuide();
    reachDistribution(g);
    const [oPlus, hPlus] = g.pairButtons('+');
    fireEvent.click(oPlus);
    fireEvent.click(hPlus);
    g.click('Athuga');
    expect(g.verdict()).toContain('Rangt');
  });
});

describe('the walkthrough draws the molecule it talks about', () => {
  it('shows each pair on the structure as it is placed', () => {
    const g = renderGuide();
    reachDistribution(g);
    const structure = () => g.container.querySelector('svg[data-lewis-structure]')!;
    const dots = () =>
      [...structure().querySelectorAll('circle')].filter((c) => c.getAttribute('r') === '2.5');
    // Before: step 4 drew nothing at all, and no step ever drew a lone pair.
    expect(structure()).not.toBeNull();
    expect(structure().querySelectorAll('line')).toHaveLength(2);
    expect(structure().querySelector('line[stroke-dasharray]')).toBeNull();
    expect(dots()).toHaveLength(0);
    fireEvent.click(g.pairButtons('+')[0]);
    expect(dots()).toHaveLength(2);
    fireEvent.click(g.pairButtons('+')[0]);
    expect(dots()).toHaveLength(4);
  });
});
