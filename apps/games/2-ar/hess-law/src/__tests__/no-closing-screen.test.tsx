// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';

/**
 * A game has a menu, section screens and a result, nothing else (`docs/game-ux-standard.md`).
 * Finishing part 3 used to open a closing screen that said "Þú hefur lokið öllum stigum!" and
 * listed `Lokið` beside levels never played (found 2026-11-02); it then opened only when the
 * level just finished completed the set. Since the move to the shared design (2026-12-23) it
 * is gone: a level ends on its own result, which leads back to the menu, and the menu's cards
 * carry the counts.
 *
 * Each level is replaced by two buttons, one that reports a result and one that goes back:
 * the routing around a level is what is tested here, and each level's own play has its tests.
 */

type LevelProps = { onComplete: (correct: number, total: number) => void; onBack: () => void };
const { fake } = vi.hoisted(() => ({
  fake: { correct: 4 },
}));
const FakeLevel = ({ onComplete, onBack }: LevelProps) => (
  <>
    <button onClick={() => onComplete(fake.correct, 6)}>Opna niðurstöðu</button>
    <button onClick={onBack}>Til baka í valmynd</button>
  </>
);
vi.mock('../components/Level1', () => ({
  LEVEL1_TITLE: '1. Formerki ΔH og reglurnar tvær',
  Level1: (props: LevelProps) => <FakeLevel {...props} />,
}));
vi.mock('../components/Level2', () => ({
  LEVEL2_TITLE: '2. Jöfnur lagðar saman',
  Level2: (props: LevelProps) => <FakeLevel {...props} />,
}));
vi.mock('../components/Level3', () => ({
  LEVEL3_TITLE: '3. ΔH úr myndunarvermi',
  Level3: (props: LevelProps) => <FakeLevel {...props} />,
}));

const STORAGE_KEY = 'hess-law-progress';
const DONE_ALL = /lokið öllum stigum|Til hamingju/;

function clickButton(container: HTMLElement, text: string) {
  const button = [...container.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').includes(text)
  );
  if (!button) throw new Error(`no button containing "${text}"`);
  fireEvent.click(button);
}

async function finishLevel(container: HTMLElement, menuLabel: string) {
  clickButton(container, menuLabel);
  await waitFor(() => clickButton(container, 'Opna niðurstöðu'));
}

const card = (container: HTMLElement, level: number) =>
  container.querySelector(`[data-level-card="level${level}"]`)?.textContent ?? '';

beforeEach(() => {
  localStorage.clear();
  fake.correct = 4;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

describe('finishing a level', () => {
  it('stays on the level, whose result is its last screen', async () => {
    const { container } = render(<App />);
    await finishLevel(container, '3. ΔH úr myndunarvermi');
    // Still the level: the result is the level's own, with its own way back.
    expect(container.textContent).toContain('Opna niðurstöðu');
    expect(container.textContent).not.toMatch(DONE_ALL);
  });

  it('opens no closing screen when the level completes the set', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level1Completed: true, level2Completed: true, level3Completed: false })
    );
    const { container } = render(<App />);
    await finishLevel(container, '3. ΔH úr myndunarvermi');
    expect(container.textContent).not.toMatch(DONE_ALL);

    clickButton(container, 'Til baka í valmynd');
    await waitFor(() => expect(card(container, 3)).toContain('4 af 6 rétt'));
    expect(container.textContent).not.toMatch(DONE_ALL);
    expect(container.textContent).toContain('3 af 3 hlutum lokið');
  });

  it('records the count as the result opens, before the way back is pressed', async () => {
    const { container } = render(<App />);
    await finishLevel(container, '1. Formerki ΔH og reglurnar tvær');
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
        level1Completed: true,
        level1Correct: 4,
        level1Total: 6,
      })
    );
  });

  it('keeps the best run on the card', async () => {
    const { container } = render(<App />);
    fake.correct = 5;
    await finishLevel(container, '2. Jöfnur lagðar saman');
    clickButton(container, 'Til baka í valmynd');
    await waitFor(() => expect(card(container, 2)).toContain('5 af 6 rétt'));

    fake.correct = 2;
    await finishLevel(container, '2. Jöfnur lagðar saman');
    clickButton(container, 'Til baka í valmynd');
    await waitFor(() => expect(card(container, 2)).toContain('5 af 6 rétt'));
  });
});
