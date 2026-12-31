/**
 * Taking names out of a text and putting them back. Everybody here is made up.
 */
import { describe, expect, it } from 'vitest';

import {
  hide,
  hidingFor,
  leftovers,
  marksIn,
  restoreComment,
  restoreQuote,
  type Person,
} from '../../lab-reports/names.js';

const PEOPLE: Person[] = [
  { label: 'Höfundur', names: ['Sýna Dæmisdóttir'] },
  { label: 'Félagi 1', names: ['Prófa Reynisdóttir'] },
  { label: 'Félagi 2', names: ['Máti Mælisson'] },
];

/** The text as it is sent. */
const sent = (text: string, people = PEOPLE, also: string[] = []) =>
  hide(text, marksIn(text, hidingFor(people, also))).text;

/** What the student is asked about. */
const asked = (text: string, people = PEOPLE, fine: string[] = []) =>
  leftovers(text, marksIn(text, hidingFor(people)), fine);

const person = (name: string): Person[] => [{ label: 'Höfundur', names: [name] }];

describe('hiding names', () => {
  it('puts one label in place of a whole name', () => {
    expect(
      sent('Höfundur: Sýna Dæmisdóttir\nSamstarfsfólk: Prófa Reynisdóttir, Máti Mælisson')
    ).toBe('Höfundur: [Höfundur]\nSamstarfsfólk: [Félagi 1], [Félagi 2]');
  });

  it('finds a name in every case, and a first name alone', () => {
    expect(sent('Ég vann með Prófu Reynisdóttur og Máta Mælissyni.')).toBe(
      'Ég vann með [Félagi 1] og [Félagi 2].'
    );
    expect(sent('Máti vigtaði saltið og Prófa las af mælinum. Mælingar Prófu voru betri.')).toBe(
      '[Félagi 2] vigtaði saltið og [Félagi 1] las af mælinum. Mælingar [Félagi 1] voru betri.'
    );
  });

  it('leaves alone the words a name is made of', () => {
    const text =
      'Sýnið var vigtað og prófað tvisvar. Þetta er dæmi um mælingu og máta til að sýna hana.';
    expect(sent(text)).toBe(text);
  });

  it('finds a name written without its accents, in capitals or over a line end', () => {
    expect(sent('Syna Daemisdottir')).toBe('[Höfundur]');
    expect(sent('SÝNA DÆMISDÓTTIR')).toBe('[Höfundur]');
    expect(sent('Skýrsluna skrifaði Sýna\nDæmisdóttir.')).toBe('Skýrsluna skrifaði [Höfundur].');
    expect(sent('Sýna Dæmis-\ndóttir')).toBe('[Höfundur]');
  });

  it('finds a name in small letters, unless it is a word as well', () => {
    expect(sent('höfundur: guðrún dæmisdóttir, með önnu', person('Guðrún Dæmisdóttir'))).toBe(
      'höfundur: [Höfundur], með önnu'
    );
    expect(sent('ég vann með guðrúnu', person('Guðrún Dæmisdóttir'))).toBe(
      'ég vann með [Höfundur]'
    );
    expect(sent('steinn í hlíðinni', person('Steinn Dæmisson'))).toBe('steinn í hlíðinni');
  });

  it('finds a name that has run together with the word beside it', () => {
    expect(sent('HöfundurSýna DæmisdóttirDagsetning')).toBe('Höfundur[Höfundur]Dagsetning');
  });

  it('finds a name with a middle name or an initial the student did not type', () => {
    expect(sent('Sýna K. Dæmisdóttir')).toBe('[Höfundur]');
  });

  it('knows a two-letter name from the symbol of an element', () => {
    expect(sent('Bo mældi hitann.', person('Bo Dæmisson'))).toBe('[Höfundur] mældi hitann.');
    expect(sent('Li hvarfast við vatn.', person('Li Chen'))).toBe('Li hvarfast við vatn.');
    expect(sent('Li Chen mældi hitann.', person('Li Chen'))).toBe('[Höfundur] mældi hitann.');
  });

  it('takes no part of a longer word', () => {
    expect(sent('Baríum er málmur.', person('Ari Dæmisson'))).toBe('Baríum er málmur.');
  });

  it('knows both the name that was typed and the one of the account', () => {
    const both = [{ label: 'Höfundur', names: ['Sýna Dæmis', 'Sýna Líf Dæmisdóttir'] }];
    expect(sent('Sýna Líf Dæmisdóttir. Líf skrifaði.', both)).toBe(
      '[Höfundur]. [Höfundur] skrifaði.'
    );
  });

  it('hides what the student was asked about and said to hide', () => {
    expect(
      sent('Kennitala: 010203-2089, netfang: SYNA@daemi.is', PEOPLE, [
        '010203-2089',
        'syna@daemi.is',
      ])
    ).toBe('Kennitala: [Falið], netfang: [Falið]');
    // A name in its other cases too, and only where it is one.
    expect(sent('Berg mældi. Mæling Bergs á bergi.', PEOPLE, ['Berg'])).toBe(
      '[Nafn] mældi. Mæling [Nafn] á bergi.'
    );
  });
});

describe('what is left', () => {
  const kinds = (text: string) => asked(text).map((one) => [one.kind, one.text]);

  it('finds a kennitala, an address and a phone number', () => {
    expect(kinds('Kt. 010203-2089, syna@daemi.is, sími 555 1234, +354 555 1234')).toEqual([
      ['email', 'syna@daemi.is'],
      ['kennitala', '010203-2089'],
      ['phone', '555 1234'],
      ['phone', '+354 555 1234'],
    ]);
  });

  it('finds one right after the letters that say what it is', () => {
    expect(kinds('Kt.010203-2089 s.555-1234')).toEqual([
      ['kennitala', '010203-2089'],
      ['phone', '555-1234'],
    ]);
    expect(kinds('S: 5551234')).toEqual([['phone', '5551234']]);
  });

  it('takes no measurement for any of them', () => {
    expect(
      kinds('Massinn var 100,0302 g. Hitinn: 21,4 °C, 555 1234 J og 6,022 · 10²³. Alls 1002032 J.')
    ).toEqual([]);
  });

  it('finds the name of somebody nobody mentioned', () => {
    expect(kinds('Hópurinn fékk hjálp frá Kristjáni Kristjánssyni í tímanum.')).toEqual([
      ['name', 'Kristjáni Kristjánssyni'],
    ]);
    expect(kinds('Samstarfsfólk: Prófa Reynisdóttir og Kai Chen')).toEqual([['name', 'Kai Chen']]);
  });

  it('finds one written in capitals, as on a title page', () => {
    expect(kinds('SKÝRSLA\nGUNNAR DÆMISSON\nSAMSTARFSFÓLK: KAI CHEN')).toEqual([
      ['name', 'GUNNAR DÆMISSON'],
      ['name', 'KAI CHEN'],
    ]);
    expect(kinds('INNGANGUR\nFRÆÐILEGUR HLUTI\nHCl og NaOH, 2 M HCL, IUPAC, pH')).toEqual([]);
  });

  it('finds the surname beside a first name that was hidden', () => {
    const left = asked('Kai Chen mældi hitann.', [{ label: 'Félagi 1', names: ['Kai'] }]);
    expect(left.map((one) => one.text)).toEqual(['Chen']);
  });

  it('leaves alone laws, instruments and books', () => {
    expect(
      kinds(
        'Lögmál Hess er notað hér. Avogadro og Celsius koma líka við sögu. Heimild: Chemistry: The Central Science, Pearson.'
      )
    ).toEqual([]);
  });

  it('says where each one stands', () => {
    const [one] = asked('Við fengum hjálp frá Kristjáni við mælinguna.');
    expect(one).toEqual({
      kind: 'name',
      text: 'Kristjáni',
      around: 'Við fengum hjálp frá Kristjáni við mælinguna.',
    });
  });

  it('asks once about each, and not about what may stand', () => {
    const text = 'Aðferð Guðrúnar er góð. Aftur er aðferð Guðrúnar notuð.';
    expect(asked(text)).toHaveLength(1);
    expect(asked(text, PEOPLE, ['Guðrúnar'])).toEqual([]);
  });
});

describe('putting the names back', () => {
  const text = 'Ég vann með Prófu Reynisdóttur í tímanum. Prófa las af hitamælinum og ég skráði.';
  const { text: hidden, places } = hide(text, marksIn(text, hidingFor(PEOPLE)));

  it('gives each quote the name as it stood at that place', () => {
    expect(hidden).toBe(
      'Ég vann með [Félagi 1] í tímanum. [Félagi 1] las af hitamælinum og ég skráði.'
    );
    expect(restoreQuote('Ég vann með [Félagi 1] í tímanum.', places)).toBe(
      'Ég vann með Prófu Reynisdóttur í tímanum.'
    );
    expect(restoreQuote('[Félagi 1] las af hitamælinum', places)).toBe('Prófa las af hitamælinum');
    expect(restoreQuote(hidden, places)).toBe(text);
  });

  it('puts them back where the brackets were dropped', () => {
    expect(restoreQuote('Félagi 1 las af hitamælinum', places)).toBe('Prófa las af hitamælinum');
  });

  it('leaves alone a reference and a label that hides nothing', () => {
    expect(restoreQuote('Varmi er orka [1].', places)).toBe('Varmi er orka [1].');
    expect(restoreQuote('[Kennari] sagði það.', places)).toBe('[Kennari] sagði það.');
  });

  it('leaves no label in a comment', () => {
    expect(restoreComment('Segðu hvað [Félagi 1] gerði.', PEOPLE)).toBe(
      'Segðu hvað Prófa Reynisdóttir gerði.'
    );
    expect(restoreComment('Hér þarf [Höfundur] að skýra betur.', PEOPLE)).toBe(
      'Hér þarf höfundur að skýra betur.'
    );
  });
});
