/**
 * Made-up reports for the server tests, as PDFs. No student wrote any of them: the repository
 * holds no student's report, name or mark.
 */
import { Document, Page, Text, renderToBuffer } from '@react-pdf/renderer';
import { createElement as h } from 'react';

/** A PDF with one page for each entry, a paragraph for each line of it. */
export async function pdfOf(pages: string[][]): Promise<Buffer> {
  return renderToBuffer(
    h(
      Document,
      null,
      pages.map((paragraphs, page) =>
        h(
          Page,
          { key: page, size: 'A4', style: { padding: 48, fontSize: 11 } },
          paragraphs.map((paragraph, index) =>
            h(Text, { key: index, style: { marginBottom: 8 } }, paragraph)
          )
        )
      )
    )
  );
}

/** A theory chapter for the lab Orka í efnahvörfum, long enough to count as a report with text. */
export const THEORY = [
  'Orka í efnahvörfum. Drög að fræðikafla.',
  'Í efnahvörfum verður orkubreyting sem kallast hvarfvarmi. Hvarf er útvermið þegar varmi losnar, en innvermið þegar varmi er tekinn upp.',
  'Mólarleysnivarmi er varminn sem losnar eða er tekinn upp þegar eitt mól af efni leysist upp í vatni.',
  'Varminn er reiknaður út frá massa lausnarinnar, eðlisvarma hennar og hitabreytingunni sem mælist.',
];

/** A results chapter with a measurement to quote. */
export const RESULTS = [
  'Niðurstöður. Massi vatnsins var 100,03 g og massi saltsins 4,02 g.',
  'Hitinn hækkaði um 9,8 °C þegar NaOH leystist upp, svo leysingin er útvermin.',
  'Mólarleysnivarmi NaOH mældist 43,1 kJ/mól, sem er nálægt því sem búast mátti við.',
];

/** The people in the made-up reports. Nobody has these names. */
export const AUTHOR = 'Sýna Dæmisdóttir';
export const PARTNERS = ['Prófa Reynisdóttir', 'Máti Mælisson'];

/** The first lines of a report that says who wrote it and who they worked with, in two cases. */
export const TITLE = [
  `Höfundur: ${AUTHOR}`,
  `Samstarfsfólk: ${PARTNERS.join(', ')}`,
  'Tilraunin var gerð með Prófu og Máta. Prófa las af hitamælinum.',
];
