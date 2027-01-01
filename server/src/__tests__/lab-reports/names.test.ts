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
      ['kennitala', '010203-2089'],
      ['email', 'syna@daemi.is'],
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

  // Each is hidden where it stands once the student says so, and let be once they say it may stand.
  it.each([
    ['kennitala', '010203-2089'],
    ['kennitala', '0102032089'],
    ['kennitala', '010203 2089'],
    ['kennitala', '010203 - 2089'],
    ['kennitala', '010203 – 2089'],
    ['kennitala', '010203--2089'],
    ['kennitala', '010203/2089'],
    ['kennitala', '010203-\n2089'],
    ['kennitala', '010203\u20112089'],
    ['kennitala', '010203\u22122089'],
    ['kennitala', '01.02.03-2089'],
    ['kennitala', '1.2.2003-2089'],
    // A kerfiskennitala, which holds no date of birth
    ['kennitala', '810203-2045'],
    ['kennitala', '9102032046'],
    ['phone', '555-1234'],
    ['phone', '555 - 1234'],
    ['phone', '555\u20111234'],
    ['phone', '(+354) 555 1234'],
    ['phone', '+354 555 12 34'],
    ['phone', '00354-5551234'],
    ['phone', '+48 123 456 789'],
    ['email', 'syna.d03@nem.daemi.is'],
    ['email', 'syna @ daemi.is'],
    ['email', 'syna@\ndaemi.is'],
    ['email', 'syna(at)daemi.is'],
    ['email', '@synadaemis'],
  ])('finds a %s written as %j, hides it and lets it stand', (kind, written) => {
    const text = `Skýrslan er hér ${written} og svo meira.`;
    const shown = written.replace(/\s+/g, ' ');
    expect(kinds(text)).toEqual([[kind, shown]]);
    expect(sent(text, [], [shown])).toBe('Skýrslan er hér [Falið] og svo meira.');
    expect(leftovers(text, marksIn(text, hidingFor([], [shown])))).toEqual([]);
    expect(leftovers(text, [], [shown])).toEqual([]);
  });

  it.each([
    ['kennitala', 'Kt: ', '01 02 03 20 89'],
    ['kennitala', 'Kennitala\n', '0 1 0 2 0 3 2 0 8 9'],
    ['kennitala', 'kt. ', '320203-2089'],
    ['kennitala', 'kt', '010203-2089'],
    ['kennitala', 'kt. ', '010203'],
    ['phone', 'tel. ', '555 1234'],
    ['phone', 'Síminn minn er ', '666 1234'],
    ['phone', 'gsm-númer: ', '6661234'],
    ['phone', 'hs. ', '555 1234'],
    ['phone', 'sími ', '555 12 34'],
    ['phone', 'Sími', '+354 555 1234'],
  ])('finds a %s after %j', (kind, word, written) => {
    const text = `${word}${written} og svo meira.`;
    expect(kinds(text)).toEqual([[kind, written]]);
    expect(sent(text, [], [written])).toBe(`${word}[Falið] og svo meira.`);
  });

  it('takes a bare number for a phone only beside a name', () => {
    expect(kinds('Prófa Reynisdóttir 666 1234')).toEqual([['phone', '666 1234']]);
    expect(kinds('Mælt var í hólfi 666 1234 sinnum.')).toEqual([]);
  });

  it('asks about an address that is only hidden in part', () => {
    const text = 'Netfang: profa.r03@daemi.is';
    expect(kinds(text)).toEqual([['email', 'profa.r03@daemi.is']]);
    expect(sent(text, PEOPLE, ['profa.r03@daemi.is'])).toBe('Netfang: [Falið]');
  });

  it.each([
    'Þrýstingurinn var 101325 Pa og síðar 98700 1020 Pa.',
    'Massi (mg) 120,5 1013 118,2 2089 010,203',
    'ISBN 978-0-13-441423-2, doi 10.1021/ed100203',
    'ln[A] = -kt + ln[A]₀ þar sem k = 0,0102032089 s⁻¹',
    'Bls. 245-2467, árin 1998-2026, kl. 10:20-12:30, 21.12.2026-22.12.2026',
    'ΔH = +285,8 kJ/mól, Ca²⁺, 555-1234 J, 6,022 · 10²³, 250 1000 1500',
  ])('leaves the numbers of a report alone: %s', (text) => {
    expect(kinds(text)).toEqual([]);
  });

  it('is quick with a long text that holds none', () => {
    const before = performance.now();
    leftovers('a.'.repeat(50_000) + '1 '.repeat(50_000) + 'sími kt. '.repeat(10_000), []);
    expect(performance.now() - before).toBeLessThan(3000);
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

  it('covers a middle name nobody typed, between two parts of a name that was', () => {
    expect(sent('Sýna Björk Dæmisdóttir mældi með Máta Þór Mælissyni.')).toBe(
      '[Höfundur] mældi með [Félagi 2].'
    );
    expect(sent('Sýna Björk Dæmisdóttir og Prófa Anna Zoé Reynisdóttir')).toBe(
      '[Höfundur] og [Félagi 1]'
    );
    expect(sent('Sýna, Prófa og Máti')).toBe('[Höfundur], [Félagi 1] og [Félagi 2]');
  });

  it('asks about a name that stands beside a part that was hidden', () => {
    const left = (text: string, people = PEOPLE) => asked(text, people).map((one) => one.text);
    expect(left('Zoé Dæmisdóttir mældi hitann.')).toEqual(['Zoé']);
    expect(left('Höfundur: Zoé Ana Dæmisdóttir')).toEqual(['Zoé Ana']);
    expect(left('Kai Chen Olsen mældi.', person('Kai Chen'))).toEqual(['Olsen']);
    expect(left('Samstarfsfólk: Zoé Kai Chen', person('Kai'))).toEqual(['Zoé', 'Chen']);
    // Not about the word a school puts in an account's name, nor the one that opens a sentence.
    expect(left('Höfundur: Nemandi Dæmisdóttir')).toEqual([]);
    expect(left('Þegar Sýna mældi hitann hækkaði hann. Með Prófu og Máta gekk vel.')).toEqual([]);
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
