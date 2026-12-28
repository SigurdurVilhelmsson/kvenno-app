/**
 * Flæðiritið, played through the menu: a map that names the ratio of each step or says why there
 * is none, a way on that comes with the end of the route and stays, and no picture that gives a
 * prediction's answer away.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  COEFFICIENT_PREDICTION,
  JOURNEYS,
  LEIDAKORT_TITLE,
  PETROL_PREDICTION,
  startLine,
  type RoutePrediction,
} from '../data/leidakort';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = (id: string) => document.querySelector<HTMLElement>(`[data-phase-card="${id}"]`)!;
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const line = () => document.querySelector('[data-route-line]')!.textContent;
const station = (id: string) => document.querySelector<HTMLElement>(`[data-station="${id}"]`)!;
const visit = (...ids: string[]) => ids.forEach((id) => fireEvent.click(station(id)));
const route = () =>
  [...document.querySelectorAll('[data-station][aria-pressed="true"]')].map((one) =>
    one.getAttribute('data-station')
  );
const legs = (kind: 'used' | 'open') =>
  [...document.querySelectorAll(`[data-leg="${kind}"]`)].map((leg) => leg.textContent);
const picture = () => screen.getByRole('img').getAttribute('aria-label');

/** Column 0 is the substance the route starts from; rows run mL, g, mól, particles. */
const ROUTES: Record<string, string[]> = {
  bensin: ['0-1', '0-2', '1-2', '1-1'],
  al: ['0-2', '1-2', '1-1'],
  metan: ['0-2', '1-2', '1-1'],
  vatn: ['0-2', '1-2', '1-1', '1-0'],
};

function open() {
  render(<App />);
  fireEvent.click(card('leidakort'));
}

function predict({ options, outcome }: RoutePrediction, held = true) {
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: option.label }));
  press('Sjá hvað gerist');
}

/** Everything before the named journey, done. */
function to(id: string) {
  open();
  predict(PETROL_PREDICTION);
  press('Áfram');
  for (const journey of JOURNEYS) {
    if (journey.id === id) return;
    visit(...ROUTES[journey.id]);
    press('Áfram');
    if (journey.id === 'al') {
      predict(COEFFICIENT_PREDICTION);
      press('Áfram');
    }
  }
}

describe('the map', () => {
  it('opens at the start of the route, with nothing walked', () => {
    to('bensin');
    expect(document.activeElement?.textContent).toBe(JOURNEYS[0].heading);
    expect(route()).toEqual(['0-0']);
    expect(line()).toBe(plain(startLine(JOURNEYS[0])));
    expect(station('0-0').textContent).toContain('Byrjun');
    expect(station('1-1').textContent).toContain('Markið');
    expect(legs('used')).toEqual([]);
    expect(legs('open')).toHaveLength(8);
    expect(onward()).toBeNull();
  });

  it('names each ratio as it is walked and writes the amounts on the way', () => {
    to('bensin');
    visit('0-1');
    expect(line()).toBe('Eðlismassi, 0,692 g/mL, breytir mL af C₈H₁₈ í g af C₈H₁₈.');
    expect(station('0-1').textContent).toContain('692 g');
    // What has not been reached yet shows no amount.
    expect(page()).not.toMatch(/2130|6,06/);
    visit('0-2', '1-2');
    expect(line()).toBe(
      'Hlutfallið úr jöfnunni, 16 CO₂ á móti 2 C₈H₁₈, breytir mólum af C₈H₁₈ í mól af CO₂.'
    );
    expect(onward()).toBeNull();
    visit('1-1');
    expect(station('1-1').textContent).toContain('2130 g');
    expect(legs('used').sort()).toEqual(
      ['Eðlismassi', 'Mólmassi', 'Mólmassi', 'Úr efnajöfnu'].sort()
    );
    for (const sentence of JOURNEYS[0].found) expect(page()).toContain(plain(sentence));
    expect(onward()).not.toBeNull();
  });

  it('stays put where no ratio leads, and says why', () => {
    to('al');
    expect(legs('open')).toEqual([]);
    visit('1-1');
    expect(route()).toEqual(['0-1']);
    expect(line()).toContain('hvorki grömm né millilítra');
    expect(onward()).toBeNull();
    visit('0-3');
    expect(route()).toEqual(['0-1']);
    expect(line()).toContain('Það er stöð á milli.');
  });

  it('steps back to a station already walked, and keeps the way on once it is there', () => {
    to('al');
    visit('0-2', '1-2', '0-2');
    expect(route()).toEqual(['0-1', '0-2']);
    expect(legs('used')).toEqual(['Mólmassi']);
    visit('1-2', '1-1');
    expect(onward()).not.toBeNull();
    visit('0-1');
    expect(route()).toEqual(['0-1']);
    expect(onward()).not.toBeNull();
  });

  it('takes the longer way round too', () => {
    to('metan');
    visit('1-3', '1-2', '1-1');
    expect(legs('used').sort()).toEqual(['Mólmassi', 'Tala Avogadros', 'Úr efnajöfnu'].sort());
    expect(onward()).not.toBeNull();
  });

  it('keeps focus on the station that was pressed, also when the way on opens', async () => {
    to('al');
    for (const id of ROUTES.al) {
      station(id).focus();
      visit(id);
    }
    expect(onward()).not.toBeNull();
    // A reveal moves focus a frame later, so give it time to.
    await act(() => new Promise((done) => setTimeout(done, 60)));
    expect(document.activeElement).toBe(station(ROUTES.al[2]));
  });

  it('gives a screen reader the substance of each station, and where the student is', () => {
    to('al');
    visit('0-2');
    const map = screen.getByRole('group', { name: 'Flæðirit' });
    expect(within(map).getByRole('button', { name: /^mól af Al$/ })).toBe(station('0-2'));
    expect(station('0-2').getAttribute('aria-current')).toBe('step');
    expect(station('0-1').getAttribute('aria-current')).toBeNull();
  });
});

describe('the predictions', () => {
  it('show nothing of the answer until it is given, in words or in the picture', () => {
    open();
    expect(picture()).toBe('Bensín 0,692 kg, koldíoxíð óþekkt.');
    expect(page()).not.toMatch(/2,13|þrefalt/);
    predict(PETROL_PREDICTION, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(picture()).toBe('Bensín 0,692 kg, koldíoxíð 2,13 kg.');
    cleanup();

    to('metan');
    cleanup();
    to('al');
    visit(...ROUTES.al);
    press('Áfram');
    expect(picture()).toBe('Ál 4,0 g, áloxíð óþekkt.');
    expect(page()).not.toContain('7,6');
    predict(COEFFICIENT_PREDICTION);
    expect(page()).toContain('Spáin stóðst');
    expect(picture()).toBe('Ál 4,0 g, áloxíð 7,6 g.');
  });
});

describe('the section', () => {
  it('stands between parts 1 and 2, counts nothing, and ends Lokið with part 2 open', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-phase-card]')].map((one) =>
      one.getAttribute('data-phase-card')
    );
    expect(cards.slice(1, 4)).toEqual(['skilja', 'leidakort', 'aefa']);
    expect(card('leidakort').textContent).toContain(LEIDAKORT_TITLE);
    cleanup();

    to('vatn');
    visit(...ROUTES.vatn);
    press('Áfram');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      '2. Keðjur í tveimur skrefum'
    );
    press('← Til baka');
    expect(card('leidakort').textContent).toContain('✓ Lokið');
    expect(card('leidakort').textContent).not.toMatch(/rétt/);
  });

  it('left part-way is not done', () => {
    to('vatn');
    press('← Til baka');
    expect(card('leidakort').textContent).not.toContain('Lokið');
  });
});
