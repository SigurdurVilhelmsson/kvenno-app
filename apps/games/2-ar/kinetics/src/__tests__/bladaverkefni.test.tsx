// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { versionsOf } from '@shared/components/PaperTasks';

import App from '../App';
import { HRADALOGMAL, ORKURIT, PAPER_TASKS as SLOTS, RUNS } from '../data/bladaverkefni';
import { clockPastNextGuard } from './next-guard-clock';

const PAPER_TASKS = SLOTS.map((slot) => versionsOf(slot)[0]);
const text = (lines: readonly string[]) => lines.join('\n').replace(/[{}]/g, '');

describe('the model answers follow from the numbers given', () => {
  it('the rate law: threefold gives ninefold, twofold gives twofold', () => {
    const [one, two, three] = RUNS;
    expect(two.a / one.a).toBeCloseTo(3);
    expect(two.rate / one.rate).toBeCloseTo(9);
    expect(three.b / one.b).toBeCloseTo(2);
    expect(three.rate / one.rate).toBeCloseTo(2);
    expect(text(HRADALOGMAL.solution)).toContain('= 0,0060 / (0,20² × 0,30) = 0,50 M⁻²s⁻¹');
    expect(text(HRADALOGMAL.solution)).toContain('= 0,50 × 0,40² × 0,40 = 0,032 M/s');
  });

  it('the energy profile: the tops stand on the levels before them', () => {
    expect(text(ORKURIT.solution)).toContain('20 + 70 = 90 kJ/mól');
    expect(text(ORKURIT.task)).toContain('ΔH = −30 kJ/mól');
  });
});

describe('Leystu á blaði', () => {
  clockPastNextGuard();
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = '';
  });
  afterEach(cleanup);

  const press = (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
  };
  const open = () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector('[data-level-card="blad"]')!);
    return container;
  };

  it('shows no answer and no checklist before the student asks for it', async () => {
    const container = open();
    for (const [i] of PAPER_TASKS.entries()) {
      expect(container.querySelector('[data-paper-solution]')).toBeNull();
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      expect(container.querySelector('[data-orkurit]')).toBeNull();
      press('Sjá lausnina');
      // Focus moves a frame after the answer opens.
      await waitFor(() =>
        expect(document.activeElement).toBe(container.querySelector('[data-paper-solution]'))
      );
      if (i < PAPER_TASKS.length - 1) press('Næsta');
    }
  });

  it('says beside the list how many lines are ticked', () => {
    const container = open();
    press('Sjá lausnina');
    const of = PAPER_TASKS[0].checks.length;
    const line = () => container.querySelector('[data-paper-ticks]')!.textContent;
    expect(line()).toBe(`Merkt við 0 af ${of}.`);
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(line()).toBe(`Merkt við 1 af ${of}.`);
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(line()).toBe(`Merkt við 0 af ${of}.`);
  });

  it('ends with Lokið, no count, and lists exactly what was not ticked', () => {
    const container = open();
    PAPER_TASKS.forEach((_, i) => {
      press('Sjá lausnina');
      // Everything but the last line of each list.
      screen
        .getAllByRole('checkbox')
        .slice(0, -1)
        .forEach((box) => fireEvent.click(box));
      press(i < PAPER_TASKS.length - 1 ? 'Næsta' : 'Sjá niðurstöður');
    });
    expect(screen.getByText('Lokið')).toBeTruthy();
    expect(container.textContent).not.toMatch(/\d af \d/);
    const missing = container.querySelector<HTMLElement>('[data-paper-missing]')!;
    expect(
      within(missing)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(PAPER_TASKS.map(({ checks }) => checks.at(-1)!.text));

    press('Æfa aftur');
    press('Sjá lausnina');
    expect(screen.getAllByRole('checkbox', { checked: false })).toHaveLength(
      PAPER_TASKS[0].checks.length
    );
  });

  it('keeps its version through a reload, also once the answer has been seen', () => {
    open();
    press('Sjá lausnina');
    const entry: unknown = window.history.state;
    const address = window.location.href;
    window.dispatchEvent(new Event('pagehide'));
    cleanup();
    window.history.replaceState(entry, '', address);
    const { container } = render(<App />);
    expect(container.querySelector('[data-paper-solution]')).toBeTruthy();
    expect(container.textContent).toContain(PAPER_TASKS[0].task[0]);
  });

  it('says so when everything was ticked', () => {
    open();
    PAPER_TASKS.forEach((_, i) => {
      press('Sjá lausnina');
      screen.getAllByRole('checkbox').forEach((box) => fireEvent.click(box));
      press(i < PAPER_TASKS.length - 1 ? 'Næsta' : 'Sjá niðurstöður');
    });
    expect(screen.getByText('Allt á gátlistunum er á blaðinu þínu.')).toBeTruthy();
  });
});
