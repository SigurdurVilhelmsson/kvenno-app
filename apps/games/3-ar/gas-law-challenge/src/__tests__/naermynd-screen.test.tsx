import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NaermyndScreen } from '../components/NaermyndScreen';

const readout = (v: string) => document.querySelector(`[data-readout="${v}"]`)?.textContent ?? '';

describe('Gaslögmál Nærmynd screen', () => {
  it('starts on Boyle with the starting state and marks what is fixed', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('1. Lögmál Boyles');
    expect(readout('P')).toMatch(/^1,00 atm/);
    expect(readout('T')).toContain('300 K (27 °C)');
    expect(readout('T')).toContain('fast');
    expect(readout('n')).toContain('fast');
    expect(readout('P')).not.toContain('fast');
  });

  it('doubles the pressure when the volume is halved', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '24' } });
    const p24 = readout('P');
    fireEvent.change(slider, { target: { value: '12' } });
    expect(p24).toMatch(/^1,03 atm/);
    expect(readout('P')).toMatch(/^2,05 atm/);
    expect(document.querySelector('[data-kinetic="push"]')?.textContent).toBe('× 1,00');
  });

  it('shows the line to absolute zero on the Charles scene only', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    expect(screen.queryByText('Rúmmál á móti hitastigi í °C')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '2. Lögmál Charles' }));
    expect(screen.getByText('Rúmmál á móti hitastigi í °C')).toBeTruthy();
    expect(readout('P')).toContain('fast');
  });

  it('adds one circle per step of the mólfjöldi slider (Avogadro)', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '4. Lögmál Avogadros' }));
    const circles = () => document.querySelectorAll('svg[data-live] circle').length;
    const before = circles();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.05' } });
    expect(circles()).toBe(before + 1);
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('21 agnir');
  });

  it('opens with the section bar and walks the scenes with Áfram', () => {
    const onBack = vi.fn();
    render(<NaermyndScreen onBack={onBack} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Nærmynd');
    expect(screen.getByLabelText('1 af 4')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Fyrra skref' }) as HTMLButtonElement).disabled
    ).toBe(true);

    for (let i = 2; i <= 4; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Áfram' }));
      expect(screen.getByLabelText(`${i} af 4`)).toBeTruthy();
    }
    // The last scene has no Áfram: the one orange button leads back to the menu.
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Fyrra skref' }));
    expect(screen.getByLabelText('3 af 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('states the scale of the picture on screen', () => {
    render(<NaermyndScreen onBack={() => {}} />);
    expect(screen.getByText(/Hver hringur er 0,050 mól/)).toBeTruthy();
  });
});
