/**
 * The case forms of Icelandic names, one or two names for each pattern. The rules were held against
 * the paradigms of 355 common first names in Beygingarlýsing íslensks nútímamáls when they were
 * written; what is kept here is a sample somebody can read.
 */
import { describe, expect, it } from 'vitest';

import { caseForms } from '../../lab-reports/case-forms.js';

/** The name, then its accusative, dative and genitive. */
const FIRST_NAMES: [string, string, string, string][] = [
  ['Anna', 'Önnu', 'Önnu', 'Önnu'],
  ['Halldóra', 'Halldóru', 'Halldóru', 'Halldóru'],
  ['Guðrún', 'Guðrúnu', 'Guðrúnu', 'Guðrúnar'],
  ['Laufey', 'Laufeyju', 'Laufeyju', 'Laufeyjar'],
  ['Björk', 'Björk', 'Björk', 'Bjarkar'],
  ['Unnur', 'Unni', 'Unni', 'Unnar'],
  ['Jón', 'Jón', 'Jóni', 'Jóns'],
  ['Ari', 'Ara', 'Ara', 'Ara'],
  ['Björn', 'Björn', 'Birni', 'Bjarnar'],
  ['Örn', 'Örn', 'Erni', 'Arnar'],
  ['Sigurður', 'Sigurð', 'Sigurði', 'Sigurðar'],
  ['Dagur', 'Dag', 'Degi', 'Dags'],
  ['Hjörtur', 'Hjört', 'Hirti', 'Hjartar'],
  ['Baldur', 'Baldur', 'Baldri', 'Baldurs'],
  ['Birgir', 'Birgi', 'Birgi', 'Birgis'],
  ['Freyr', 'Frey', 'Frey', 'Freys'],
  ['Snær', 'Snæ', 'Snævi', 'Snævar'],
  ['Steinn', 'Stein', 'Steini', 'Steins'],
  ['Kristinn', 'Kristin', 'Kristni', 'Kristins'],
  ['Egill', 'Egil', 'Agli', 'Egils'],
  ['Hrafnkell', 'Hrafnkel', 'Hrafnkatli', 'Hrafnkels'],
  ['Páll', 'Pál', 'Páli', 'Páls'],
];

describe('caseForms', () => {
  it.each(FIRST_NAMES)('%s: %s, %s, %s', (...forms) => {
    const made = caseForms(forms[0]);
    for (const form of forms) expect(made, form).toContain(form.toLowerCase());
  });

  it('makes the forms of a name after a father or a mother', () => {
    expect(caseForms('Dæmisdóttir')).toEqual(
      expect.arrayContaining(['dæmisdóttir', 'dæmisdóttur'])
    );
    expect(caseForms('Mælisson')).toEqual(
      expect.arrayContaining(['mælisson', 'mælissyni', 'mælissonar'])
    );
  });

  it('gives the name itself first, and each form once', () => {
    for (const [name] of FIRST_NAMES) {
      const made = caseForms(name);
      expect(made[0]).toBe(name.toLowerCase());
      expect(new Set(made).size).toBe(made.length);
    }
  });
});
