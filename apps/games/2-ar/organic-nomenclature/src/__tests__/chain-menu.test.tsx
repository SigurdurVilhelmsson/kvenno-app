// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';
import { CHAIN_LENGTH_OPTIONS, NAME_FROM_RIGHT_END } from '../components/ChainScreen';
import { CHAIN_ITEMS } from '../data/skeletons';
import {
  comingRun,
  finish,
  markChain,
  pickEnd,
  pickName,
  predict,
  press,
  setUpChainPlay,
} from './chain-play';

/**
 * "Lengsta keðjan" in the game's menu: a practice card beside the three levels. It opens
 * a section screen with no game header, keeps its best run where the levels keep theirs,
 * and comes back to its own card.
 */

setUpChainPlay();

const STORAGE_KEY = 'organic-nomenclature-progress';
const card = () => screen.getByRole('button', { name: /Lengsta keðjan/ });
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');

function openSection() {
  const run = comingRun();
  press(/Lengsta keðjan/);
  return run;
}
function answerPredictions() {
  predict(`${CHAIN_LENGTH_OPTIONS[1]} kolefni`);
  predict(NAME_FROM_RIGHT_END);
}

describe('the card', () => {
  it('stands beside the levels as practice, with no result before a run', () => {
    render(<App />);
    expect(card().getAttribute('data-level-card')).toBe('chain');
    expect(card().textContent).toContain('Æfing');
    expect(card().textContent).toContain('Greinóttir alkanar');
    expect(card().textContent).not.toMatch(/af \d+ rétt/);
  });

  it('opens a section screen: its own bar, and no game header', () => {
    render(<App />);
    openSection();
    expect(screen.getByRole('heading', { level: 1, name: 'Lengsta keðjan' })).toBeTruthy();
    expect(screen.getByText('1/7')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Fleiri viðfangsefni/ })).toBeNull();
  });

  it('is where Til baka returns to, not the next level to play', async () => {
    render(<App />);
    openSection();
    press(/Til baka/);
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('data-level-card')).toBe('chain')
    );
  });
});

describe('the result of a run', () => {
  it('is kept, and shown on the card', () => {
    render(<App />);
    const run = openSection();
    answerPredictions();
    finish(run);
    expect(stored()).toMatchObject({ chainCorrect: CHAIN_ITEMS, chainTotal: CHAIN_ITEMS });
    press('Til baka í valmynd');
    expect(card().textContent).toContain(`${CHAIN_ITEMS} af ${CHAIN_ITEMS} rétt`);
  });

  it('does not finish a level, so the closing screen stays shut', () => {
    render(<App />);
    const run = openSection();
    answerPredictions();
    finish(run);
    press('Til baka í valmynd');
    expect(stored().level1Completed).toBe(false);
    expect(screen.queryByText('Til hamingju!')).toBeNull();
  });

  it('is not lowered by a worse run after it', () => {
    render(<App />);
    const first = openSection();
    answerPredictions();
    finish(first);
    // A second run, with the first item's chain numbered from the wrong end.
    const second = comingRun();
    press('Æfa aftur');
    markChain(second[0]);
    pickEnd(second[0], 'wrong');
    press('Reyna aftur');
    pickEnd(second[0]);
    pickName(second[0]);
    press('Næsta');
    finish(second, 1);
    expect(screen.getByText(`${CHAIN_ITEMS - 1} af ${CHAIN_ITEMS} rétt`)).toBeTruthy();
    expect(stored().chainCorrect).toBe(CHAIN_ITEMS);
  });

  it('is raised by a better run', () => {
    render(<App />);
    const first = openSection();
    answerPredictions();
    markChain(first[0]);
    pickEnd(first[0], 'wrong');
    press('Reyna aftur');
    pickEnd(first[0]);
    pickName(first[0]);
    press('Næsta');
    finish(first, 1);
    expect(stored().chainCorrect).toBe(CHAIN_ITEMS - 1);
    const second = comingRun();
    press('Æfa aftur');
    finish(second);
    expect(stored().chainCorrect).toBe(CHAIN_ITEMS);
  });
});
