/**
 * The quote check, on text as PDFs really hold it. The passages are made up; the oddities are the
 * ones LibreOffice and pdfjs produced from a Word document in December 2026.
 */

import { describe, expect, it } from 'vitest';

import { quoteFound, searchable, squash } from '../../lab-reports/quotes.js';

describe('squash', () => {
  it('keeps letters and digits alone, in one case', () => {
    expect(squash('  Hitinn hækkaði\num 9,8 °C. ')).toBe('hitinnhækkaðium98c');
  });

  it('reads sub- and superscripts as the digits they are', () => {
    expect(squash('NH₄NO₃ og Cu²⁺')).toBe('nh4no3ogcu2');
  });

  it('reads the italic letters of a Word equation as letters', () => {
    expect(squash('𝑞 = 𝐶𝑠 ∙ 𝑚 ∙ ∆𝑇')).toBe(squash('q = Cs · m · ΔT'));
  });
});

describe('quoteFound', () => {
  // A page as pdfjs gives it: lines broken mid-sentence, small digits pushed to the end of the
  // line, the delta of ΔH out of place.
  const page = [
    'Tilgangur tilraunarinnar er að mæla mólarleysnivarma NaOH og NH NO   og bera saman við ₄   ₃ ',
    'viðurkennd gildi. ',
    'Í efnahvörfum verður orkubreyting sem kallast hvarfvarmi. Hvarf er útvermið þegar varmi ',
    'losnar og   H er neikvætt, en innvermið þegar varmi er tekinn upp. Δ ',
    'NaOH   98,42   100,03   4,02   9,8 ',
    'Mólarleysnivarmi NaOH mældist −43,1 kJ/mól. ',
    'Leysing NaOH er útvermin því hitinn hækkaði um 9,8 °C. Skekkjan stafar líklega af varmatapi ',
    'til umhverfisins. ',
  ].join('\n');
  // The same document as pandoc reads it: equations written out, every digit in its place.
  const fromWord = [
    'Tilgangur tilraunarinnar er að mæla mólarleysnivarma NaOH og NH₄NO₃ og bera saman við viðurkennd gildi.',
    'losnar og ΔH er neikvætt',
    'q = C_(s) ⋅ m ⋅ ΔT    (1)',
  ].join('\n');
  const pdf = searchable(page);
  const both = searchable(`${page}\n\n${fromWord}`);

  it('finds a sentence across a line break', () => {
    expect(quoteFound(pdf, 'Skekkjan stafar líklega af varmatapi til umhverfisins.')).toBe(true);
  });

  it('finds a line of a table by its numbers', () => {
    expect(quoteFound(pdf, 'NaOH 98,42 100,03 4,02 9,8')).toBe(true);
  });

  it('finds a passage whose small digits the PDF holds away from their letters', () => {
    expect(
      quoteFound(pdf, 'mæla mólarleysnivarma NaOH og NH₄NO₃ og bera saman við viðurkennd gildi')
    ).toBe(true);
    expect(quoteFound(pdf, 'mólarleysnivarma NaOH og NH4NO3 og bera saman')).toBe(true);
  });

  it('finds a passage with a symbol out of place, when it is long enough to be sure', () => {
    expect(quoteFound(pdf, 'Hvarf er útvermið þegar varmi losnar og ΔH er neikvætt')).toBe(true);
  });

  it('finds an equation only where the text holds it, which a PDF from LibreOffice does not', () => {
    expect(quoteFound(pdf, 'q = Cs · m · ΔT')).toBe(false);
    expect(quoteFound(both, 'q = Cs · m · ΔT')).toBe(true);
    expect(quoteFound(both, 'q = C_s ⋅ m ⋅ ΔT (1)')).toBe(true);
  });

  it('does not find a passage that changes a measurement', () => {
    expect(quoteFound(pdf, 'Mólarleysnivarmi NaOH mældist −43,1 kJ/mól')).toBe(true);
    expect(quoteFound(pdf, 'Mólarleysnivarmi NaOH mældist −44,3 kJ/mól')).toBe(false);
    expect(quoteFound(pdf, 'Leysing NaOH er útvermin því hitinn hækkaði um 8,9 °C')).toBe(false);
    expect(quoteFound(both, 'Mólarleysnivarmi NaOH mældist −44,27 kJ/mól')).toBe(false);
  });

  it('finds a passage with a misspelling put right, as a model does when it copies', () => {
    expect(quoteFound(pdf, 'Skekkjan stafar líklega af varmatapi til umhverfissins.')).toBe(true);
  });

  it('does not find a paraphrase', () => {
    expect(quoteFound(pdf, 'Nemandinn segir að hvarfið sé útvermið vegna hitahækkunar')).toBe(
      false
    );
    expect(quoteFound(pdf, 'Varmi tapaðist líklega út í umhverfið og því er skekkja')).toBe(false);
  });

  it('needs every piece of a quote that leaves words out', () => {
    expect(quoteFound(pdf, 'hitinn hækkaði um 9,8 °C … varmatapi til umhverfisins')).toBe(true);
    expect(quoteFound(pdf, 'hitinn hækkaði um 9,8 °C [...] varmatapi til umhverfisins')).toBe(true);
    expect(quoteFound(pdf, 'hitinn hækkaði um 9,8 °C … vegna mæliskekkju í voginni')).toBe(false);
  });

  it('does not take a quote too short to mean anything', () => {
    expect(quoteFound(pdf, 'NaOH')).toBe(false);
    expect(quoteFound(pdf, '…')).toBe(false);
    expect(quoteFound(pdf, '')).toBe(false);
    expect(quoteFound(pdf, 'já … nei … og')).toBe(false);
  });

  it('stays quick on a long report full of one repeated phrase', () => {
    const long = searchable('Hitinn hækkaði um nokkrar gráður í hverri mælingu. '.repeat(4000));
    const started = Date.now();
    expect(
      quoteFound(long, 'Hitinn hækkaði um nokkrar gráður í hverri tilraun sem gerð var.')
    ).toBe(false);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
