import { cleanup, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { InteractiveGraphProps } from '@shared/components';

import {
  answer,
  answerWrong,
  clockPastGuards,
  failTwice,
  field,
  openProblem,
  press,
  setTemperature,
  slider,
  stubBrowser,
} from './play';

/**
 * The question's answer is not on screen while the question is open (mobile-pass decision
 * 109 (c), ruled 2026-10-23).
 *
 * **Why this exists.** Each problem asks for ΔG° at the slider's temperature and whether the
 * reaction is spontaneous there. Beside the answer card, the slider panel printed that ΔG°
 * and its verdict live, the graph's point carried the value as its label and the verdict as
 * its colour, and a box said in green or red which side of T_cross the slider stood. A
 * student could copy the answer in both modes, and in Keppnishamur slide to T_cross and
 * answer 0 and jafnvægi. Now all of it waits for the answer to be out: right, or printed
 * after a level's second wrong try. A first wrong try shows none of it. The substituted
 * formula and the line stay: the first is the scaffold, and reading a sign off the second is
 * part of what is taught.
 */

const drawn: InteractiveGraphProps[] = [];

vi.mock('@shared/components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@shared/components')>();
  return {
    ...actual,
    InteractiveGraph: (props: InteractiveGraphProps) => {
      drawn.push(props);
      return null;
    },
  };
});

clockPastGuards();

beforeEach(() => {
  drawn.length = 0;
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Id 11, Haber at its 500 K: ΔG° = −91,8 − 500 × (−0,199) = 7,7 kJ/mol, not spontaneous,
// with a T_cross of 461 K inside the slider's range.
const HABER = 11;
const HABER_DELTA_G = '7,7 kJ/mól';
const HABER_PLACE = '500 K er yfir umbreytingarhitastiginu';
/** The graph's point at the temperature in use, the one labelled with its ΔG°. */
const temperaturePoint = () => drawn.at(-1)!.markers?.find((m) => m.x === 500);
/** The two bars of ΔH° against TΔS°, which sum to ΔG°. */
const tugOfWar = (container: HTMLElement) => within(container).queryByText(/^Reipitog:/);

function expectHidden(container: HTMLElement) {
  const text = container.textContent ?? '';
  expect(text).not.toContain(HABER_DELTA_G);
  expect(text).not.toContain(HABER_PLACE);
  expect(text).not.toContain('Útreikningur');
  expect(tugOfWar(container)).toBeNull();
  expect(temperaturePoint()).toBeUndefined();
  // The substituted formula and T_cross stay.
  expect(container.querySelector('[data-thermo-setup]')!.textContent).toBe(
    'ΔG° = (−91,8) − (500)(−0,199)'
  );
  expect(text).toContain('461 K');
}

function expectShown(container: HTMLElement) {
  const text = container.textContent ?? '';
  expect(text).toContain(HABER_DELTA_G);
  expect(text).toContain(HABER_PLACE);
  expect(text).toContain('Útreikningur við 500 K');
  expect(tugOfWar(container)).not.toBeNull();
  expect(temperaturePoint()?.label).toBe('8 kJ/mól');
}

describe.each(['learning', 'challenge'] as const)('%s', (mode) => {
  it('shows no ΔG°, verdict, bars or point before Athuga', () => {
    const { container } = openProblem(HABER, mode);
    expectHidden(container);
  });

  it('shows them once a right answer is checked', () => {
    const { container } = openProblem(HABER, mode);
    answer(container, '7,7', 'non-spontaneous');
    expectShown(container);
  });
});

describe('a level', () => {
  it('still shows none of it after a first wrong try', () => {
    const { container } = openProblem(HABER);
    answerWrong(container);
    expectHidden(container);
    press(container, 'Reyna aftur');
    expectHidden(container);
  });

  it('shows it all once the second try is wrong too', () => {
    const { container } = openProblem(HABER);
    failTwice(container);
    expectShown(container);
  });
});

describe('Keppnishamur', () => {
  it('shows it all with its one wrong answer', () => {
    const { container } = openProblem(HABER, 'challenge');
    answerWrong(container);
    expectShown(container);
  });
});

describe('the temperature slider', () => {
  it('is the student’s until the first check, fixed until the answer is out, then free', () => {
    const { container } = openProblem(HABER);
    expect(slider(container)!.disabled).toBe(false);
    setTemperature(container, 600);
    expect(field(container).getAttribute('aria-label')).toBe('ΔG° við 600 K í kJ/mól');

    answerWrong(container);
    expect(slider(container)!.disabled).toBe(true);
    press(container, 'Reyna aftur');
    // The second try is at the question the verdict was about.
    expect(slider(container)!.disabled).toBe(true);
    expect(field(container).getAttribute('aria-label')).toBe('ΔG° við 600 K í kJ/mól');

    answerWrong(container);
    expect(slider(container)!.disabled).toBe(false);
  });

  it('says from the start why it will stop moving', () => {
    const { container } = openProblem(HABER);
    const note = container.querySelector(`#${slider(container)!.getAttribute('aria-describedby')}`);
    expect(note!.textContent).toBe('Læst frá fyrsta svari þar til lausnin birtist.');
  });

  it('is not offered in Keppnishamur, which asks at the problem’s own temperature', () => {
    // With the slider free a player could slide to T_cross and answer 0 and jafnvægi.
    const { container } = openProblem(HABER, 'challenge');
    expect(slider(container)).toBeNull();
    expect(within(container).getByText('500 K (227 °C)')).toBeTruthy();
    expect(field(container).getAttribute('aria-label')).toBe('ΔG° við 500 K í kJ/mól');
  });
});
