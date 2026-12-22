import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { NaermyndScreen } from '../components/NaermyndScreen';
import { STEPS } from '../data/naermynd-steps';

const labels = () => screen.getAllByRole('img').map((el) => el.getAttribute('aria-label'));

// The way on ignores a press within 400 ms of a step change; these tests press at once.
clockPastNextGuard();

describe('Hvarfhraði Nærmynd screen', () => {
  it('starts both flasks full', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 32 af 32 ögnum eftir.',
      'Núllta stig (hugsað): 32 af 32 ögnum eftir.',
    ]);
  });

  it('agrees at one half-life and parts at two', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '2. Einn helmingunartími' }));
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 16 af 32 ögnum eftir.',
      'Núllta stig (hugsað): 16 af 32 ögnum eftir.',
    ]);
    fireEvent.click(screen.getByRole('button', { name: '3. Tveir helmingunartímar' }));
    expect(labels()).toEqual([
      'Fyrsta stig: H₂O₂: 8 af 32 ögnum eftir.',
      'Núllta stig (hugsað): 0 af 32 ögnum eftir.',
    ]);
    expect(screen.getByText('Ekkert eftir')).toBeTruthy();
  });

  it('moves both flasks with the slider', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '5. Kannaðu sjálf/ur' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '18' } });
    expect(labels()[0]).toBe('Fyrsta stig: H₂O₂: 4 af 32 ögnum eftir.');
  });

  // The pattern every Nærmynd shares (docs/game-ux-standard.md): the bar says `Nærmynd` with
  // the step as its position, grey goes back a step, orange goes on, and the last step's way
  // on is the menu.
  it('walks the steps with Áfram and ends at the menu', () => {
    const onBack = vi.fn();
    const { unmount } = render(<NaermyndScreen onBack={onBack} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Nærmynd' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Helmingunartími' })).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);
    for (let i = 0; i < STEPS.length - 1; i++) {
      expect(screen.getByLabelText(`${i + 1} af ${STEPS.length}`)).toBeTruthy();
      expect(
        screen.getByRole('heading', { level: 3, name: `${i + 1}. ${STEPS[i].title}` })
      ).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    }
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByLabelText(`${STEPS.length - 1} af ${STEPS.length}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('prints every number with a decimal comma', () => {
    for (let i = 0; i < STEPS.length; i++) {
      const { container, unmount } = render(<NaermyndScreen onBack={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: `${i + 1}. ${STEPS[i].title}` }));
      expect(container.textContent).not.toMatch(/\d\.\d/);
      unmount();
    }
  });
});
