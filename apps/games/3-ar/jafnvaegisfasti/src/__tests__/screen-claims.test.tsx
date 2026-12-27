import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { reactionQuotient } from '@shared/engine/equilibrium';

import { KannaMixtures } from '../components/KannaMixtures';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { reactionBy } from '../data/reactions';

/**
 * What the screens say, held to what the game does.
 */

afterEach(cleanup);

describe("Skilja's first step", () => {
  it('says what doubling [SO₃] really does', () => {
    // Kc = [SO₃]² / ([SO₂]²·[O₂]). A step whose whole point is what a coefficient does once said
    // the opposite of what its own equation gives (a species below the line was said to raise Q),
    // so the claim is worked out here.
    const so2 = reactionBy('so2-so3');
    const base = { 'SO₂': 0.5, 'O₂': 0.5, 'SO₃': 0.5 };
    const ratio = reactionQuotient(so2, { ...base, 'SO₃': 1.0 }) / reactionQuotient(so2, base);
    expect(ratio).toBeCloseTo(4, 12);

    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    expect((document.body.textContent ?? '').replace(/\s+/g, ' ')).toContain(
      'Ef [SO₃] tvöfaldast fjórfaldast því teljarinn.'
    );
  });
});

describe("Kanna's counter", () => {
  it('counts the mixture already on screen', () => {
    // The first mixture opens selected, with its result showing. The counter
    // used to read 0/4 beside it, and a student who tried the other three was
    // held at 3/4 until they tapped the one already chosen.
    render(<KannaMixtures onDone={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('Prófaðu allar fjórar blöndurnar (1/4)');
    // No button stands there that cannot be pressed: the line is in its place.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();

    for (const preset of ['Bara myndefni', 'Mikið af myndefnum', 'Þynnri hvarfefni']) {
      fireEvent.click(screen.getByText(preset));
    }
    const done = screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
    expect(done.disabled).toBe(false);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain(
      'Q endar alltaf á 0,64.'
    );
  });
});
