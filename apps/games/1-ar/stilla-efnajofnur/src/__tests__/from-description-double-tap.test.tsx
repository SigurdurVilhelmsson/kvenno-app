// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FromDescription, chipsFor } from '../components/FromDescription';
import { DESCRIBED_REACTIONS, label } from '../data/descriptions';

/**
 * Step 1 of "Frá lýsingu til jöfnu" must be right before step 2 opens, so its row
 * is built by hand: "Athuga", and after a wrong pick "Reyna aftur" in the same
 * place. The second tap of a double tap on "Reyna aftur" lands on "Athuga" with
 * the wrong substances still picked. That tap is dropped, so the student gets to
 * change the pick before it is checked again.
 */

let clock = 1000;

beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const current = () => {
  const text = document.querySelector('[data-item-start] p')!.textContent;
  return DESCRIBED_REACTIONS.find((x) => x.description === text)!;
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const button = (name: string) => screen.queryByRole('button', { name });

/** A wrong pick: one right reactant, and on the products' side a formula that is not one. */
function pickWrong() {
  const r = current();
  const group = (heading: string) => screen.getByRole('group', { name: heading });
  const first = r.reactants[0];
  fireEvent.click(
    within(group('Hvarfefni (vinstra megin)')).getByRole('button', {
      name: label(first.formula, first.state),
    })
  );
  const decoy = chipsFor(r, 'products').find(
    (chip) => !r.products.some((s) => label(s.formula, s.state) === chip)
  )!;
  fireEvent.click(within(group('Myndefni (hægra megin)')).getByRole('button', { name: decoy }));
}

describe('a double tap on Reyna aftur in step 1', () => {
  it('does not check the same pick again', () => {
    render(<FromDescription onComplete={() => {}} onBack={() => {}} />);
    pickWrong();
    press('Athuga');
    expect(button('Reyna aftur')).toBeTruthy();

    clock += 2000;
    press('Reyna aftur');
    expect(button('Athuga')).toBeTruthy();
    // The second tap, 150 ms later, on the Athuga that has just come back.
    clock += 150;
    press('Athuga');
    expect(button('Athuga')).toBeTruthy();
    expect(button('Reyna aftur')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
  });

  it('checks a deliberate press once the wait is over', () => {
    render(<FromDescription onComplete={() => {}} onBack={() => {}} />);
    pickWrong();
    press('Athuga');
    clock += 2000;
    press('Reyna aftur');
    clock += 400;
    press('Athuga');
    expect(button('Athuga')).toBeNull();
  });
});
