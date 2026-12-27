import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import App from '../App';

/**
 * The menu offers to start over once something is done, and asks before it clears, as every
 * game's does (`MenuReset`). This one offered no way until the clarity review, 2026-12-26.
 */

const KEY = 'dimensional-analysis-progress';
const reset = () => screen.queryByRole('button', { name: 'Endurstilla' });

beforeEach(() => localStorage.clear());

describe('starting over', () => {
  it('is not offered while nothing is done', () => {
    render(<App />);
    expect(reset()).toBeNull();
  });

  it('asks first, and then clears every card', () => {
    localStorage.setItem(KEY, JSON.stringify({ completed: [1], level0Correct: 5, level0Total: 8 }));
    render(<App />);
    fireEvent.click(reset()!);
    expect(document.body.textContent).toMatch(/Lokið| rétt/);
    fireEvent.click(screen.getByRole('button', { name: 'Já, endurstilla' }));
    expect(document.querySelector('main')!.textContent).not.toMatch(/✓/);
    expect(reset()).toBeNull();
  });

  it('is offered after a practice alone', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ completed: [], accuracyCorrect: 4, accuracyTotal: 6 })
    );
    render(<App />);
    expect(reset()).not.toBeNull();
  });
});
