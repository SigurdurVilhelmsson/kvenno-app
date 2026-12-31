import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

/**
 * The menu's cards must agree with the game the student is playing: each level
 * records its result as its result screen opens, and the card shows it.
 *
 * Part 1, part 3 and the bench are replaced by stand-ins here: playing them
 * through for real would take the test past what it is about, which is what
 * App does with the result. `level-results.test.tsx` plays the real levels and
 * `lausnabekkur-screen.test.tsx` the real bench.
 */
vi.mock('../components/Level1', () => ({
  Level1: ({ onComplete, onBack }: { onComplete: () => void; onBack: () => void }) => (
    <>
      <button onClick={() => onComplete()}>result opens</button>
      <button onClick={onBack}>back</button>
    </>
  ),
}));
vi.mock('../components/Lausnabekkur', () => ({
  Lausnabekkur: ({
    onComplete,
    onBack,
  }: {
    onComplete: (correct: number, total: number) => void;
    onBack: () => void;
  }) => (
    <>
      <button onClick={() => onComplete(5, 8)}>result opens</button>
      <button onClick={onBack}>back</button>
    </>
  ),
}));
vi.mock('../components/Level3', () => ({
  Level3: ({
    onComplete,
    onBack,
  }: {
    onComplete: (correct: number, total: number) => void;
    onBack: () => void;
  }) => (
    <>
      <button onClick={() => onComplete(3, 10)}>result opens</button>
      <button onClick={onBack}>back</button>
    </>
  ),
}));

const KEY = 'lausnirProgress';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Progress as the game saved it before counts replaced points. */
const OLD_FORMAT_ALL_DONE = {
  level0Score: 150,
  level0Completed: true,
  level1Score: 600,
  level1Completed: true,
  level2Score: 1200,
  level2Completed: true,
  level3Score: 8,
  level3Completed: true,
  totalGamesPlayed: 4,
};

const card = (name: RegExp) => screen.getByRole('button', { name });

describe('the menu is nine cards in the platform order', () => {
  it('lists Nærmynd, then Rafkleyfi and parts 1 to 3 with Kanna leysni in front of part 2, Jónir í lausn and Leystu á blaði, then the bench', () => {
    const { container } = render(<App />);
    const cards = [...container.querySelectorAll('[data-level-card]')].map((el) =>
      el.getAttribute('data-level-card')
    );
    expect(cards).toEqual([
      'naermynd',
      '0',
      '1',
      'kannaleysni',
      '2',
      '3',
      'jonir',
      'blad',
      'lausnabekkur',
    ]);
  });

  it('has no progress tile, no formula list and no "how it works" box', () => {
    // The cards carry each level's result; the rest was the old menu's own.
    localStorage.setItem(KEY, JSON.stringify(OLD_FORMAT_ALL_DONE));
    const { container } = render(<App />);
    expect(container.textContent).not.toMatch(
      /Stigum lokið|Hvernig virkar þetta|Formúlur \(Stig 3\)/
    );
  });
});

describe('a card shows a count per level, never points (decision 58 (b))', () => {
  it('shows Rafkleyfi, which the old counter once left out', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level0Completed: true, level0Correct: 9, level0Total: 15 })
    );
    render(<App />);
    expect(card(/Rafkleyfi/).textContent).toContain('✓ 9 af 15 rétt');
  });

  it('shows "N af M rétt" on a level played since the change', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level2Completed: true, level2Correct: 9, level2Total: 12 })
    );
    render(<App />);
    expect(card(/2\. Hvað breytir styrk og leysni\?/).textContent).toContain('✓ 9 af 12 rétt');
  });

  it('shows old saved points as "Lokið", with no count and no total', () => {
    localStorage.setItem(KEY, JSON.stringify(OLD_FORMAT_ALL_DONE));
    const { container } = render(<App />);
    expect(card(/2\. Hvað breytir styrk og leysni\?/).textContent).toContain('✓ Lokið');
    expect(card(/2\. Hvað breytir styrk og leysni\?/).textContent).not.toContain('1200');
    expect(container.textContent).not.toMatch(/Heildarstig|\d+\s*stig\b|Leikir/);
  });
});

describe('a level is recorded as its result opens, and stays on its result', () => {
  it('records part 1 as done with no count, and does not open part 2', () => {
    render(<App />);
    fireEvent.click(card(/1\. Styrkur lausnar/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));

    // Still in part 1: the result screen is the level's own, with the way back on it.
    expect(screen.getByRole('button', { name: 'back' })).toBeDefined();
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved.level1Completed).toBe(true);
    expect(saved.level1Correct).toBeUndefined();

    fireEvent.click(screen.getByRole('button', { name: 'back' }));
    expect(card(/1\. Styrkur lausnar/).textContent).toContain('✓ Lokið');
  });

  it('records part 3 with its count', () => {
    render(<App />);
    fireEvent.click(card(/3\. Reikna styrk og þynningu/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));

    expect(card(/3\. Reikna styrk og þynningu/).textContent).toContain('✓ 3 af 10 rétt');
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved).toMatchObject({ level3Completed: true, level3Correct: 3, level3Total: 10 });
  });

  it('keeps the best run', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 9, level3Total: 10 })
    );
    render(<App />);
    fireEvent.click(card(/3\. Reikna styrk og þynningu/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));
    expect(card(/3\. Reikna styrk og þynningu/).textContent).toContain('✓ 9 af 10 rétt');
  });

  it('does not compare with a count out of another total', () => {
    // Part 3 counted eleven problems until the one in ppm or ppb became Ítarefni.
    localStorage.setItem(
      KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 11, level3Total: 11 })
    );
    render(<App />);
    fireEvent.click(card(/3\. Reikna styrk og þynningu/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));
    expect(card(/3\. Reikna styrk og þynningu/).textContent).toContain('✓ 3 af 10 rétt');
  });

  it('has no closing screen: the menu is where every level ends', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level0Completed: true,
        level0Correct: 12,
        level0Total: 15,
        level1Completed: true,
        level2Completed: true,
        level2Correct: 10,
        level2Total: 12,
        level3Completed: false,
      })
    );
    const { container } = render(<App />);
    fireEvent.click(card(/3\. Reikna styrk og þynningu/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));

    expect(container.textContent).not.toContain('Þú hefur lokið öllum stigum!');
    expect(card(/Rafkleyfi/).textContent).toContain('12 af 15 rétt');
    expect(card(/2\. Hvað breytir styrk og leysni\?/).textContent).toContain('10 af 12 rétt');
    expect(card(/3\. Reikna styrk og þynningu/).textContent).toContain('3 af 10 rétt');
  });

  it('records the bench with its count, keeps the best run, and never marks it a level done', () => {
    render(<App />);
    expect(card(/Lausnatilraunin/).textContent).not.toContain('rétt');
    fireEvent.click(card(/Lausnatilraunin/));
    // The bench has its own bar: the site header is the menu's alone.
    expect(document.querySelector('header')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));

    expect(card(/Lausnatilraunin/).textContent).toContain('✓ 5 af 8 rétt');
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved).toMatchObject({ lausnabekkurCorrect: 5, lausnabekkurTotal: 8 });
    expect(Object.keys(saved).some((key) => /lausnabekkurCompleted/.test(key))).toBe(false);
    // Something is saved, so the reset is offered.
    expect(screen.getByRole('button', { name: 'Endurstilla' })).toBeDefined();
  });

  it('gives Kanna leysni a card of its own: a page to try, then Byrja opens part 2', () => {
    // Siggi, 2026-12-24: the curves had no card, only a grey button inside part 2.
    vi.useFakeTimers();
    try {
      render(<App />);
      expect(card(/Kanna leysni/).textContent).not.toContain('Lokið');
      fireEvent.click(card(/Kanna leysni/));

      // A section screen: its own bar, no site header, and nothing to check.
      expect(document.querySelector('header')).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: 'Kanna leysni' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();

      // A line stands where the button will, until the slider has been moved and the gases looked at.
      expect(screen.getByRole('status').textContent).toBe(
        'Prófaðu að draga sleðann og skoða lofttegundirnar.'
      );
      expect(screen.queryByRole('button', { name: 'Byrja' })).toBeNull();
      fireEvent.change(screen.getByRole('slider', { name: /Hitastig/ }), {
        target: { value: '60' },
      });
      expect(screen.getByRole('status').textContent).toBe('Skoðaðu nú lofttegundirnar.');
      expect(screen.queryByRole('button', { name: 'Byrja' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Lofttegundir' }));
      expect(screen.queryByRole('status')).toBeNull();

      // The button has only just appeared: a tap still on its way to the
      // slider does not press it.
      fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
      expect(screen.getByRole('heading', { level: 1, name: 'Kanna leysni' })).toBeDefined();
      expect(JSON.parse(localStorage.getItem(KEY) ?? '{}').kannaLeysniCompleted).toBeUndefined();

      vi.advanceTimersByTime(450);
      fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    } finally {
      vi.useRealTimers();
    }

    // Part 2 is open, the practice the page stands in front of.
    expect(
      screen.getByRole('heading', { level: 1, name: /2\. Hvað breytir styrk og leysni\?/ })
    ).toBeDefined();
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(saved.kannaLeysniCompleted).toBe(true);
    // Nothing is counted, and part 2 is not done by it.
    expect(Object.keys(saved).some((key) => /kannaLeysni(Correct|Total)/.test(key))).toBe(false);
    expect(saved.level2Completed).toBeFalsy();

    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(card(/Kanna leysni/).textContent).toContain('✓ Lokið');
    expect(card(/2\. Hvað breytir styrk og leysni\?/).textContent).not.toContain('Lokið');
    expect(screen.getByRole('button', { name: 'Endurstilla' })).toBeDefined();
  });

  it('leaves Kanna leysni undone when the student goes back without trying it', () => {
    render(<App />);
    fireEvent.click(card(/Kanna leysni/));
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(card(/Kanna leysni/).textContent).not.toContain('Lokið');
    expect(localStorage.getItem(KEY) ?? '').not.toContain('kannaLeysni');
  });

  it('keeps the bench’s best run', () => {
    localStorage.setItem(KEY, JSON.stringify({ lausnabekkurCorrect: 7, lausnabekkurTotal: 8 }));
    render(<App />);
    fireEvent.click(card(/Lausnatilraunin/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));
    expect(card(/Lausnatilraunin/).textContent).toContain('✓ 7 af 8 rétt');
  });

  it('offers the reset only once something is done', () => {
    render(<App />);
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
    fireEvent.click(card(/1\. Styrkur lausnar/));
    fireEvent.click(screen.getByRole('button', { name: 'result opens' }));
    fireEvent.click(screen.getByRole('button', { name: 'back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Endurstilla' }));
    fireEvent.click(screen.getByRole('button', { name: 'Já, endurstilla' }));
    expect(card(/1\. Styrkur lausnar/).textContent).not.toContain('Lokið');
  });
});
