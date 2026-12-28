import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatScientific } from '@shared/utils';

import App from '../App';
import { answerOf, formatK } from '../components/GibbsKScreen';
import { GIBBS_K_PROBLEMS, problemDeltaG, type GibbsKProblem } from '../data/gibbs-k';
import { formatRounded } from '../utils/format';
import {
  clockPastGuards,
  entryAlert,
  has,
  isRight,
  next,
  panel,
  position,
  press,
  reason,
  resultCount,
  stubBrowser,
  verdictGroup,
} from './play';

/**
 * "ΔG° og K", played through the menu as a student would: the teaching page with its slider,
 * then the seven problems on the shared practice loop.
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TOTAL = GIBBS_K_PROBLEMS.length;

function open() {
  const { container } = render(<App />);
  press(container, /ΔG° og K/);
  return container;
}

/** Open the screen and go on to the problems. */
function practise() {
  const container = open();
  press(container, 'Byrja');
  return container;
}

/** Type `value` as the answer to the problem on screen: K in two fields, ΔG° in one. */
function type(container: HTMLElement, value: number) {
  const k = within(container).queryByLabelText('Tala');
  if (k) {
    const exponent = Math.floor(Math.log10(value));
    fireEvent.change(k, {
      target: { value: (value / 10 ** exponent).toFixed(3).replace('.', ',') },
    });
    fireEvent.change(within(container).getByLabelText('Veldisvísir'), {
      target: { value: String(exponent) },
    });
  } else {
    fireEvent.change(within(container).getByLabelText('ΔG° í kJ/mól'), {
      target: { value: value.toFixed(2).replace('.', ',') },
    });
  }
}

function answer(container: HTMLElement, value: number) {
  type(container, value);
  press(container, 'Athuga');
}

/** K in the form the two fields take, beside its plain form where that is how it is printed. */
const asTyped = (k: number) => {
  const power = formatScientific(k, 2);
  return formatK(k) === power ? power : `${formatK(k)} (${power})`;
};

/** The answer as the panel prints it once it is out. */
const printed = (p: GibbsKProblem) =>
  p.kind === 'G-fra-K'
    ? `ΔG° = ${formatRounded(answerOf(p), 1)} kJ/mól`
    : `${p.symbol} = ${asTyped(answerOf(p))}`;

/** The problem's name on screen. */
const heading = (container: HTMLElement) =>
  container.querySelector('#thermo-gibbsk-problem')?.textContent;

describe('the teaching page', () => {
  it('opens from the menu with the section’s heading focused', async () => {
    const container = open();
    const bar = within(container).getByRole('heading', { level: 1 });
    expect(bar.textContent).toBe('4. ΔG° og K');
    await waitFor(() => expect(document.activeElement).toBe(bar));
    expect(position(container)).toBeNull();
  });

  it('moves K with the slider: 1 at 0, and on the right side of 1 either way', () => {
    const container = open();
    const slider = within(container).getByLabelText(/^ΔG° = /);
    const k = () => container.querySelector('[data-gibbsk-k]')!.textContent;
    fireEvent.change(slider, { target: { value: '0' } });
    expect(k()).toBe('K = 1,0');
    expect(within(container).getByText(/K = 1: svipað magn/)).toBeTruthy();
    fireEvent.change(slider, { target: { value: '-60' } });
    expect(k()).toMatch(/× 10¹⁰$/);
    fireEvent.change(slider, { target: { value: '6' } });
    expect(k()).toBe('K = 0,089');
    expect(within(container).getByText(/K < 1: meira af hvarfefnum/)).toBeTruthy();
  });

  it('ends in one Byrja, which opens the first problem', () => {
    const container = open();
    expect(has(container, 'Athuga')).toBe(false);
    press(container, 'Byrja');
    expect(heading(container)).toBe(GIBBS_K_PROBLEMS[0].name);
    expect(position(container)).toBe(`1 af ${TOTAL}`);
  });

  it('read again in the middle of a round, it keeps the round and goes on with Áfram', () => {
    const container = practise();
    answer(container, answerOf(GIBBS_K_PROBLEMS[0]));
    next(container);
    expect(heading(container)).toBe(GIBBS_K_PROBLEMS[1].name);

    press(container, 'Skýring og sleði');
    expect(within(container).getByLabelText(/^ΔG° = /)).toBeTruthy();
    expect(has(container, 'Byrja')).toBe(false);
    press(container, 'Áfram');
    expect(heading(container)).toBe(GIBBS_K_PROBLEMS[1].name);
    expect(position(container)).toBe(`2 af ${TOTAL}`);
  });
});

describe('the seven problems', () => {
  it('all right is "7 af 7 rétt", with focus on each verdict, and the menu keeps the count', async () => {
    const container = practise();
    for (const p of GIBBS_K_PROBLEMS) {
      expect(heading(container)).toBe(p.name);
      answer(container, answerOf(p));
      expect(isRight(container), p.id).toBe(true);
      await waitFor(() => expect(document.activeElement).toBe(verdictGroup(container)));
      next(container);
    }
    expect(resultCount(container)).toBe(`${TOTAL} af ${TOTAL} rétt`);
    expect(within(container).getByRole('heading', { level: 1 }).textContent).toBe('4. ΔG° og K');

    press(container, 'Til baka í valmynd');
    expect(within(container).getByText(`✓ ${TOTAL} af ${TOTAL} rétt`)).toBeTruthy();
  });

  it('Æfa aftur starts a new round from the first problem', () => {
    const container = practise();
    for (const p of GIBBS_K_PROBLEMS) {
      answer(container, answerOf(p));
      next(container);
    }
    press(container, 'Æfa aftur');
    expect(heading(container)).toBe(GIBBS_K_PROBLEMS[0].name);
    expect(position(container)).toBe(`1 af ${TOTAL}`);
    expect(panel(container)).toBeNull();
  });

  it('a first wrong try names the slip and not the answer, and keeps what was typed', () => {
    const container = practise();
    const first = GIBBS_K_PROBLEMS[0];
    answer(container, 1 / answerOf(first));
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toContain('Formerkið snerist við');
    expect(panel(container)).not.toContain('Rétt svar');
    expect(panel(container)).not.toContain(formatK(answerOf(first)));
    // No working yet: it gives the answer.
    expect(verdictGroup(container)!.querySelector('ol')).toBeNull();

    press(container, 'Reyna aftur');
    expect(panel(container)).toBeNull();
    expect((within(container).getByLabelText('Tala') as HTMLInputElement).value).not.toBe('');
  });

  it('a right second try counts', () => {
    const container = practise();
    answer(container, 1 / answerOf(GIBBS_K_PROBLEMS[0]));
    press(container, 'Reyna aftur');
    answer(container, answerOf(GIBBS_K_PROBLEMS[0]));
    expect(isRight(container)).toBe(true);
    next(container);
    for (const p of GIBBS_K_PROBLEMS.slice(1)) {
      answer(container, answerOf(p));
      next(container);
    }
    expect(resultCount(container)).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('a second wrong try prints the answer with its working, and is not counted', () => {
    const container = practise();
    const first = GIBBS_K_PROBLEMS[0];
    answer(container, 1 / answerOf(first));
    press(container, 'Reyna aftur');
    press(container, 'Athuga');
    expect(isRight(container)).toBe(false);
    expect(panel(container)).toContain(`Rétt svar: ${printed(first)}.`);
    expect(has(container, 'Reyna aftur')).toBe(false);
    expect(verdictGroup(container)!.querySelector('ol')!.textContent).toContain(
      formatK(answerOf(first))
    );

    next(container);
    for (const p of GIBBS_K_PROBLEMS.slice(1)) {
      answer(container, answerOf(p));
      next(container);
    }
    expect(resultCount(container)).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('a wrong answer that is no known slip gets the method, with no number in it', () => {
    const container = practise();
    for (const p of GIBBS_K_PROBLEMS) {
      // A third of the answer is none of the slips: not its inverse, a thousandth or log₁₀.
      answer(container, p.kind === 'G-fra-K' ? answerOf(p) / 3 : answerOf(p) * 37);
      const said = reason(container);
      expect(said, p.id).not.toMatch(/Rétt svar/);
      expect(said.replace(/1000|ΔG°|H°|S°/g, ''), p.id).not.toMatch(/\d/);
      next(container);
    }
  });

  it('asks again, without using a try, for an empty or unreadable answer', () => {
    const container = practise();
    press(container, 'Athuga');
    expect(entryAlert(container)).toMatch(/báða reitina/);
    expect(panel(container)).toBeNull();

    // Both tries are still there.
    answer(container, 1 / answerOf(GIBBS_K_PROBLEMS[0]));
    expect(entryAlert(container)).toBe('');
    expect(has(container, 'Reyna aftur')).toBe(true);
  });

  it('reads joules for kilojoules as its own mistake on a ΔG° problem', () => {
    const container = practise();
    for (const p of GIBBS_K_PROBLEMS) {
      if (p.kind === 'G-fra-K') {
        answer(container, answerOf(p) * 1000);
        expect(panel(container)).toContain('ekki breytt í J/mól');
        return;
      }
      answer(container, answerOf(p));
      next(container);
    }
    throw new Error('No ΔG° problem in the set');
  });

  it('gives each K problem’s ΔG° only where the problem states it', () => {
    // A problem that gives ΔH° and ΔS° asks for ΔG° on the way; printing it would do the step.
    const container = practise();
    for (const p of GIBBS_K_PROBLEMS) {
      if (p.kind === 'K-fra-HS') {
        const given = container.querySelector('[data-gibbsk-given]')!.textContent ?? '';
        expect(given, p.id).not.toContain(formatRounded(problemDeltaG(p)!, 1));
      }
      answer(container, answerOf(p));
      next(container);
    }
  });
});
