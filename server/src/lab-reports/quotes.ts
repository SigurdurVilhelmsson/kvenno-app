/**
 * Is a quoted passage in the report?
 *
 * The model gives a quote from the report as the evidence for each verdict. Nothing but this check
 * stands between a student and a quote the model made up, so a verdict whose quote is not found is
 * set aside for the teacher (`reply.ts`).
 *
 * The comparison is on letters and digits alone. The report's text comes out of a PDF, where line
 * ends, hyphens, ligatures, sub- and superscripts and the italic letters of an equation all differ
 * from what a reader would type, and the model reads the page as a reader does.
 */

/** Letters and digits only, in one case, with compatibility forms folded (H₂O and 𝑞 read as h2o and q). */
export function squash(text: string): string {
  return (
    text
      // The increment sign Word's equations use is a symbol; the Greek letter is the one typed.
      .replace(/\u2206/g, '\u0394')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '')
  );
}

/** A piece of a quote shorter than this, squashed, could be found by chance. */
const MIN_PIECE = 6;
/** Pieces at least this long may be found loosely, across a page break or a stray character. */
const MIN_LOOSE = 24;
const GRAM = 8;
const LOOSE_SHARE = 0.7;
/** The most places in the text a loose search looks at, so that a long report cannot stall it. */
const MAX_PLACES = 150;
/** A piece at least this long may be found with the small digits of its formulas set aside. */
const MIN_FORMULA_FREE = 16;

/**
 * The same, with the small digits of formulas left out: sub- and superscript characters, and a
 * digit that stands right after a letter or a closing bracket (H2O, (OH)2, Cu2+). A number written
 * on the line (9,8 °C, 0,1 M) stays, so a quote that gets a measurement wrong is never found this way.
 */
function squashFormulaFree(text: string): string {
  return squash(
    text
      .replace(/[\u00b2\u00b3\u00b9\u2070-\u209f]+/g, '')
      .normalize('NFKC')
      .replace(/(?<=[\p{L})\]])\d+/gu, '')
  );
}

/** A report's text, made ready once for every quote checked against it. */
export interface Searchable {
  plain: string;
  formulaFree: string;
}

export function searchable(text: string): Searchable {
  return { plain: squash(text), formulaFree: squashFormulaFree(text) };
}

/**
 * Found with something in the way: a page number where the passage crosses a page, a footnote
 * mark, a character the PDF holds differently, a misspelling the model put right as it quoted. At
 * least 70 % of the piece's runs of eight characters must stand close together in the text.
 *
 * Numbers get no such leeway. Every number of the piece must stand in the same stretch of text as
 * written, or a quote that changed a measurement would pass for the student's own.
 */
function looselyFound(text: string, piece: string): boolean {
  if (piece.length < MIN_LOOSE) return false;
  const numbers = piece.match(/\p{N}+/gu) ?? [];
  const grams: string[] = [];
  for (let start = 0; start + GRAM <= piece.length; start += 1) {
    grams.push(piece.slice(start, start + GRAM));
  }
  const needed = Math.ceil(grams.length * LOOSE_SHARE);
  const tried = new Set<number>();
  for (let anchor = 0; anchor < grams.length; anchor += GRAM) {
    let at = text.indexOf(grams[anchor]);
    while (at !== -1) {
      // A run that is common in the report gives many places to look; the passage is at one of the
      // first, or it is not there.
      if (tried.size >= MAX_PLACES) return false;
      const from = Math.max(0, at - anchor - GRAM);
      if (!tried.has(from)) {
        tried.add(from);
        const window = text.slice(from, from + piece.length + 4 * GRAM);
        let hits = 0;
        for (const gram of grams) if (window.includes(gram)) hits += 1;
        if (hits >= needed && numbers.every((number) => window.includes(number))) return true;
      }
      at = text.indexOf(grams[anchor], at + 1);
    }
  }
  return false;
}

/**
 * Whether `quote` stands in the report's text (`searchable`).
 *
 * A quote may leave words out with an ellipsis; every piece long enough to check must be found. A
 * quote with no such piece cannot be checked, and counts as not found.
 */
export function quoteFound(text: Searchable, quote: string): boolean {
  const pieces = quote
    .split(/\[\s*(?:…|\.{3,})\s*\]|\(\s*(?:…|\.{3,})\s*\)|…|\.{3,}/u)
    .filter((piece) => squash(piece).length >= MIN_PIECE);
  if (pieces.length === 0) return false;
  return pieces.every((raw) => {
    const piece = squash(raw);
    if (text.plain.includes(piece) || looselyFound(text.plain, piece)) return true;
    // Some PDFs hold the small digits of a formula away from their letters: NH₄NO₃ as "NH NO"
    // with "₄ ₃" at the end of the line.
    const formulaFree = squashFormulaFree(raw);
    if (formulaFree.length < MIN_FORMULA_FREE || formulaFree === piece) return false;
    return text.formulaFree.includes(formulaFree) || looselyFound(text.formulaFree, formulaFree);
  });
}
