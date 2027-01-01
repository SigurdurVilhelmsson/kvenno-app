import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { saveResult } from '@kvenno/shared/utils/results';

import { App } from '../App';

const open = (path = '/efnafraedi/nidurstodur') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );

const day = new Date(2027, 0, 9);

afterEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Mínar niðurstöður', () => {
  it('says so while there is nothing to show', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mínar niðurstöður');
    expect(screen.getByText(/Hér er ekkert enn/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Prenta' })).toBeNull();
  });

  it('lists each game once, under its own year, by the name on its card', () => {
    saveResult(
      '/efnafraedi/2-ar/games/rafeindabygging.html',
      'Blokkir',
      { correct: 5, total: 6, first: 4 },
      day
    );
    saveResult('/efnafraedi/1-ar/games/molmassi.html', 'Kanna', {}, day);
    saveResult('/efnafraedi/1-ar/games/ekki-til.html', 'Kanna', {}, day);
    open();
    const years = screen.getAllByRole('region');
    expect(
      years.map((year) => within(year).getByRole('heading', { level: 2 }).textContent)
    ).toEqual(['1. ár', '2. ár']);
    expect(years[0].textContent).toContain('MólhugtakiðKannaLokið9.1.2027');
    expect(years[1].textContent).toContain(
      'RafeindabyggingBlokkir5 af 6 rétt4 í fyrstu tilraun9.1.2027'
    );
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
  });

  it('prints the page, with a name that is not kept', () => {
    const print = vi.fn();
    window.print = print;
    saveResult('/efnafraedi/1-ar/games/molmassi.html', 'Kanna', {}, day);
    open();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Anna' } });
    fireEvent.click(screen.getByRole('button', { name: 'Prenta' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(JSON.stringify({ ...localStorage })).not.toContain('Anna');
  });

  it('asks before it empties the list', () => {
    saveResult('/efnafraedi/1-ar/games/molmassi.html', 'Kanna', {}, day);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Eyða listanum' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hætta við' }));
    expect(screen.getByText('Mólhugtakið')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Eyða listanum' }));
    fireEvent.click(screen.getByRole('button', { name: 'Já, eyða' }));
    expect(screen.getByText(/Hér er ekkert enn/)).toBeTruthy();
  });

  it('is linked from the chemistry page', () => {
    open('/efnafraedi');
    expect(screen.getByRole('link', { name: 'Mínar niðurstöður' }).getAttribute('href')).toBe(
      '/efnafraedi/nidurstodur'
    );
  });
});
