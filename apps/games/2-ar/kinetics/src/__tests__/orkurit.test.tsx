// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  CATALYST,
  DELTA_H,
  EA_SLOW,
  KOMPLEX,
  MATCH,
  MILLIEFNI,
  PROFILES,
  SLOW,
  STEPS,
  activationEnergies,
  deltaH,
  letterOf,
  placeAt,
  rightPlaces,
  slowStep,
  stepsOf,
  type Profile,
} from '../data/orkurit';
import { clockPastNextGuard } from './next-guard-clock';

const profiles = Object.entries(PROFILES) as [string, Profile][];
const right = (item: typeof STEPS) => item.options.find(({ correct }) => correct)!.id;

describe('the profiles', () => {
  it.each(profiles)('%s climbs to every top and falls from it', (_, profile) => {
    expect(profile.length % 2).toBe(1);
    profile.forEach((energy, i) => {
      if (placeAt(profile, i) !== 'toppur') return;
      expect(energy).toBeGreaterThan(profile[i - 1]);
      expect(energy).toBeGreaterThan(profile[i + 1]);
    });
  });

  it.each(profiles)('%s has one slow step, and its top is the highest', (_, profile) => {
    const energies = activationEnergies(profile);
    expect(energies.filter((e) => e === Math.max(...energies))).toHaveLength(1);
    expect(profile[2 * slowStep(profile) - 1]).toBe(Math.max(...profile));
  });
});

describe('the answers', () => {
  it('follow from the profiles drawn', () => {
    expect(right(STEPS)).toBe(String(stepsOf(PROFILES.threeSteps)));
    expect(right(SLOW)).toBe(String(slowStep(PROFILES.slowMiddle)));
    const fits = MATCH.options.filter(
      ({ profile }) => stepsOf(profile) === 2 && slowStep(profile) === 1 && deltaH(profile) < 0
    );
    expect(fits.map(({ id }) => id)).toEqual(
      MATCH.options.filter(({ correct }) => correct).map(({ id }) => id)
    );
  });

  it.each([EA_SLOW, DELTA_H, CATALYST])(
    '$id: no slip is the answer, and none stands twice',
    ({ target }) => {
      const values = target.slips.map(({ value }) => value);
      expect(new Set(values).size).toBe(values.length);
      for (const value of [...values, 0, target.raw * 2, target.raw / 2, NaN])
        expect(target.accepts(value)).toBe(false);
      expect(target.accepts(target.raw)).toBe(true);
    }
  );
});

describe('the practice', () => {
  clockPastNextGuard();
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const type = (value: string) =>
    fireEvent.change(document.querySelector('[data-lab-field] input')!, { target: { value } });
  const radio = (at: number) => fireEvent.click(screen.getAllByRole('radio')[at]);
  const tick = (places: number[]) =>
    places.forEach((i) => fireEvent.click(screen.getByRole('checkbox', { name: letterOf(i) })));
  const answers = [
    () => radio(STEPS.options.findIndex(({ correct }) => correct)),
    () => tick(rightPlaces(MILLIEFNI)),
    () => tick(rightPlaces(KOMPLEX)),
    () => radio(SLOW.options.findIndex(({ correct }) => correct)),
    () => type('80'),
    () => type('-40'),
    () => type('40'),
    () => radio(MATCH.options.findIndex(({ correct }) => correct)),
  ];
  const open = () => {
    render(<App />);
    fireEvent.click(document.querySelector('[data-level-card="orkurit"]')!);
    press('Byrja');
  };

  it('counts every right answer and keeps the count on the menu', () => {
    open();
    for (const answer of answers) {
      answer();
      press('Athuga');
      press(/^(Næsta|Sjá niðurstöður)$/);
    }
    press('Til baka í valmynd');
    expect(document.querySelector('[data-level-card="orkurit"]')!.textContent).toContain(
      '8 af 8 rétt'
    );
  });

  it('wants every top, and says a place is missing without naming it', () => {
    open();
    for (const answer of answers.slice(0, 2)) {
      answer();
      press('Athuga');
      press('Næsta');
    }
    tick([1, 3]);
    press('Athuga');
    expect(screen.getByText(/^Það vantar stað\./)).toBeTruthy();
    expect(document.querySelector('.feedback-panel')!.textContent).not.toMatch(/B, D og F/);
    press('Reyna aftur');
    tick([5]);
    press('Athuga');
    expect(screen.getByText('Rétt!')).toBeTruthy();
  });

  it('has a key for the minus sign where ΔH is typed', () => {
    open();
    for (const answer of answers.slice(0, 5)) {
      answer();
      press('Athuga');
      press('Næsta');
    }
    type('40');
    press('Athuga');
    expect(screen.getByText(/^Skoðaðu formerkið\./)).toBeTruthy();
    press('Reyna aftur');
    press('Skipta um formerki');
    press('Athuga');
    expect(screen.getByText('Rétt!')).toBeTruthy();
  });
});
