import { fireEvent, within } from '@testing-library/react';

import { SHEET, WORD, type BuiltRule, type Family } from '../data/reglublad';

/**
 * Plays the rule sheet (the first part of Skilja) through its real buttons,
 * for the tests that write a rule or need to get past the sheet.
 */

/** The word's button: its name is the word and, in small print, what it means. */
const wordButton = (root: HTMLElement, soluble: boolean) =>
  within(root).getByRole('radio', {
    name: new RegExp(`^${soluble ? WORD.soluble : WORD.insoluble}`),
  });

export const chip = (root: HTMLElement, formula: string) =>
  within(root).getByRole('checkbox', { name: formula });

/** Sets the rule on screen to `built`, whatever it was. */
export function writeRule(root: HTMLElement, family: Family, built: BuiltRule) {
  fireEvent.click(wordButton(root, built.soluble));
  for (const partner of family.partners) {
    const box = chip(root, partner.formula);
    const want = built.exceptions.includes(partner.formula);
    if ((box.getAttribute('aria-checked') === 'true') !== want) fireEvent.click(box);
  }
}

export const check = (root: HTMLElement) =>
  fireEvent.click(within(root).getByRole('button', { name: 'Athuga' }));

/** The family whose rule is on screen, by its heading. */
export function currentFamily(root: HTMLElement): Family {
  const name = within(root).getByRole('heading', { level: 3 }).textContent;
  const found = SHEET.find((family) => family.name === name);
  if (!found) throw new Error(`no family of the sheet is headed "${name}"`);
  return found;
}

/**
 * Writes the right rule for every family of the sheet, and leaves the last one.
 * `beforePress` runs ahead of each `Athuga` and `Næsta`, for a test that moves
 * its own clock past the guard on a button that has just appeared.
 */
export function throughSheet(root: HTMLElement, beforePress: () => void = () => {}) {
  for (const family of SHEET) {
    writeRule(root, family, family.answer!);
    beforePress();
    check(root);
    beforePress();
    fireEvent.click(within(root).getByRole('button', { name: 'Næsta' }));
  }
}
