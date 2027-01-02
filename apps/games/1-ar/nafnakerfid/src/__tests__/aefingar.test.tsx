// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { AnyTask } from '@shared/components/Sections';

import App from '../App';
import { ENSKA, FLOKKUN, REYNSLA } from '../components/Aefingar';
import { ENSKA_SUBSTANCES, englishSlip, plain } from '../data/enska';
import { FLOKKUN_FORMULAS, kindOf } from '../data/flokkun';
import { empirical } from '../data/reynsluformula';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * The three practices on what the autumn course's tests ask (2027-01-01). Names, kinds and
 * empirical formulas are worked out in the data, so here they stand written by hand.
 */
clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(cleanup);

const substance = (formula: string) =>
  ENSKA_SUBSTANCES.flat().find((one) => one.formula === formula)!;

describe('the data', () => {
  it('sorts every formula as a chemist does', () => {
    const kinds = Object.fromEntries(FLOKKUN_FORMULAS.flat().map((f) => [f, kindOf(f)]));
    expect(kinds).toEqual({
      MgO: 'einfalt',
      'Al₂O₃': 'einfalt',
      'ZnBr₂': 'einfalt',
      'FeCl₃': 'einfalt',
      'CuBr₂': 'einfalt',
      AgF: 'einfalt',
      'KNO₃': 'fjolatoma',
      'Na₂SO₄': 'fjolatoma',
      'Li₃PO₄': 'fjolatoma',
      'NH₄Cl': 'fjolatoma',
      'NH₄NO₃': 'fjolatoma',
      '(NH₄)₂SO₄': 'fjolatoma',
      'CaCO₃': 'fjolatoma',
      'Ba(OH)₂': 'fjolatoma',
      'Mg(NO₃)₂': 'fjolatoma',
      'SO₂': 'sameind',
      'NO₂': 'sameind',
      'CO₂': 'sameind',
      'CCl₄': 'sameind',
      'PCl₃': 'sameind',
      'SF₆': 'sameind',
      'N₂O₅': 'sameind',
      'OF₂': 'sameind',
      'P₄O₁₀': 'sameind',
    });
  });

  it('puts the English names together as IUPAC writes them', () => {
    expect(ENSKA_SUBSTANCES.flat().map(({ formula, en }) => `${formula} ${en}`)).toEqual([
      'MgCl₂ magnesium chloride',
      'Na₂O sodium oxide',
      'KBr potassium bromide',
      'CaCO₃ calcium carbonate',
      'KNO₃ potassium nitrate',
      'Na₂SO₄ sodium sulfate',
      'Fe₂O₃ iron(III) oxide',
      'Cu₂O copper(I) oxide',
      'SnO₂ tin(IV) oxide',
      'CO₂ carbon dioxide',
      'SO₂ sulfur dioxide',
      'SF₆ sulfur hexafluoride',
      'N₂O₄ dinitrogen tetroxide',
      'PCl₅ phosphorus pentachloride',
      'N₂O₅ dinitrogen pentoxide',
      'Pb(NO₃)₂ lead(II) nitrate',
      'CuSO₄ copper(II) sulfate',
      'Co(NO₃)₂ cobalt(II) nitrate',
    ]);
  });

  it('takes the spellings a dictionary gives', () => {
    for (const typed of ['Iron (III) Oxide', ' iron(iii)  oxide '])
      expect(plain(typed)).toBe(plain('iron(III) oxide'));
    expect(plain('sodium sulphate')).toBe('sodium sulfate');
    expect(plain('dinitrogen tetraoxide')).toBe(plain('dinitrogen tetroxide'));
    expect(plain('dinitrogen tetroxide')).not.toBe(plain('nitrogen tetroxide'));
  });

  it.each([
    ['MgCl₂', 'magnesiumchloride', 'eitt orð'],
    ['MgCl₂', 'magnesíumklóríð', 'íslenska heitið'],
    ['MgCl₂', 'magnesium dichloride', 'forskeyti'],
    ['MgCl₂', 'magnesium chlorine', 'Fyrra orðið er rétt'],
    ['KNO₃', 'kalium nitrate', 'Hvað heitir kalíum á ensku?'],
    ['Fe₂O₃', 'iron oxide', 'Hér vantar hleðslu málmsins'],
    ['Fe₂O₃', 'iron(II) oxide', 'Hleðslan er ekki rétt'],
    ['CO₂', 'carbon oxide', 'hve mörg atóm'],
    ['N₂O₄', 'dinitrogen pentoxide', 'Berðu forskeytið'],
    ['N₂O₄', 'nitrogen tetroxide', 'Hvað heitir nitur á ensku'],
    ['CuSO₄', 'salt', 'tvö orð'],
  ])('%s as `%s`: names the slip', (formula, typed, said) => {
    expect(englishSlip(substance(formula), typed)).toContain(said);
  });

  it('reduces a formula to the lowest whole numbers', () => {
    const lowest = (formula: string) => empirical(formula).formula;
    expect(['N₂O₄', 'C₆H₆', 'C₃H₈', 'C₆H₁₂O₆', 'S₂Cl₂'].map(lowest)).toEqual([
      'NO₂',
      'CH',
      'C₃H₈',
      'CH₂O',
      'SCl',
    ]);
    expect(['C₂H₄', 'P₄O₁₀', 'N₂O₅', 'C₂H₂O₄', 'P₄O₆'].map(lowest)).toEqual([
      'CH₂',
      'P₂O₅',
      'N₂O₅',
      'CHO₂',
      'P₂O₃',
    ]);
    expect(['H₂O₂', 'C₆H₁₄', 'C₂H₆O', 'C₄H₈O₂', 'C₄H₁₀'].map(lowest)).toEqual([
      'HO',
      'C₃H₇',
      'C₂H₆O',
      'C₂H₄O',
      'C₂H₅',
    ]);
  });

  it('never prints an answer in what a wrong try is told', () => {
    for (const { en, formula } of ENSKA_SUBSTANCES.flat())
      for (const typed of ['x y', en.replace(' ', ''), en.split(' ')[0], `x ${en.split(' ')[1]}`])
        expect(englishSlip(substance(formula), typed).toLowerCase()).not.toContain(
          en.split(' ')[1]
        );
  });
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Gives the answer a task prints. */
function answer(task: AnyTask) {
  const field = document.querySelector<HTMLInputElement>('[data-text-field] input');
  const blanks = [...document.querySelectorAll<HTMLInputElement>('[data-blanks] input')];
  if (field) fireEvent.change(field, { target: { value: task.answer } });
  else if (blanks.length > 0) {
    const counts = [...task.answer.matchAll(/[A-Z][a-z]?([₀-₉]*)/g)].map(([, sub]) =>
      sub === '' ? '1' : sub.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)))
    );
    blanks.forEach((blank, i) => fireEvent.change(blank, { target: { value: counts[i] } }));
  } else
    fireEvent.click(
      screen.getAllByRole('radio').find((radio) => radio.textContent?.trim() === task.answer)!
    );
}

describe.each([
  ['flokkun', FLOKKUN, false],
  ['enska', ENSKA, true],
  ['reynsla', REYNSLA, true],
] as const)('%s on screen', (id, places, teaches) => {
  it('plays all three versions from the menu and keeps the count', () => {
    render(<App />);
    fireEvent.click(document.querySelector(`[data-level-card="${id}"]`)!);
    if (teaches) press('Byrja');
    for (let round = 0; round < 3; round += 1) {
      for (const versions of places) {
        expect(document.querySelector('[data-item]')!.getAttribute('data-item')).toBe(
          versions[round].id
        );
        answer(versions[round]);
        press('Athuga');
        expect(screen.getByRole('group', { name: 'Niðurstaða' }).textContent).toContain('Rétt');
        press(/^(Næsta|Sjá niðurstöður)$/);
      }
      const all = `${places.length} af ${places.length} rétt`;
      expect(document.querySelector('[data-result]')?.textContent).toBe(all);
      if (round < 2) press('Æfa aftur');
    }
    press('Til baka í valmynd');
    expect(document.querySelector(`[data-level-card="${id}"]`)!.textContent).toContain(
      `${places.length} af ${places.length} rétt`
    );
  });
});
