/**
 * The case forms an Icelandic name can take, worked out from the name as its bearer writes it.
 *
 * A report says „með Önnu“ and „mælingar Bjarnar“, so looking for „Anna“ and „Björn“ alone would
 * leave half the names standing. The forms are made by rule and never looked up: asking a
 * dictionary on the web would send the student's name to one more place.
 *
 * The rules make too many forms rather than too few. A form nobody uses costs nothing, since it is
 * never found; one that is missing leaves a name in the report. They were held against the
 * paradigms of 355 common first names in Beygingarlýsing íslensks nútímamáls on 2026-12-31, and
 * `case-forms.test.ts` keeps the patterns those names showed.
 */

/** The last `from` in the stem, turned into `to`: „ann“ gives „önn“, „kristján“ is left alone. */
function shiftLast(stem: string, from: string, to: string): string | undefined {
  const at = stem.lastIndexOf(from);
  return at === -1 ? undefined : stem.slice(0, at) + to + stem.slice(at + from.length);
}

/** The stem as it can stand before an ending in -i, -ar or -s: „björn“ gives „birn“ and „bjarn“. */
function shifted(stem: string): string[] {
  const found = [stem];
  const add = (form: string | undefined) => {
    if (form) found.push(form);
  };
  add(shiftLast(stem, 'jö', 'i'));
  add(shiftLast(stem, 'jö', 'ja'));
  add(shiftLast(stem, 'ö', 'e'));
  add(shiftLast(stem, 'ö', 'a'));
  add(shiftLast(stem, 'a', 'e'));
  add(shiftLast(stem, 'e', 'a'));
  add(shiftLast(stem, 'o', 'e'));
  return found;
}

/** Every form of one part of a name, in lower case. The part itself is the first of them. */
export function caseForms(part: string): string[] {
  const name = part.toLocaleLowerCase('is');
  const forms = new Set<string>([name]);
  const add = (...made: string[]) => made.forEach((form) => forms.add(form));

  if (/.d[óo]ttir$/.test(name)) {
    const stem = name.slice(0, -'óttir'.length);
    add(`${stem}óttur`, `${stem}óttir`, `${stem}ottir`, `${stem}ottur`, `${stem}ætur`);
    return [...forms];
  }
  if (/..son$/.test(name)) {
    const stem = name.slice(0, -'on'.length);
    add(`${stem}yni`, `${stem}onar`, `${stem}ynir`, `${name}s`);
    return [...forms];
  }

  // Any name can take these, whatever it ends in: Jóns, Kristjáni, Guðrúnu, Guðrúnar, Laufeyju.
  add(`${name}s`);
  const last = name.at(-1)!;
  if (!/[aiueoyáéíóúýæö]/.test(last)) {
    for (const stem of shifted(name)) add(`${stem}i`, `${stem}ar`, `${stem}s`, `${stem}jar`);
    add(`${name}u`);
  }
  if (/ey$|[áéíóúýæö]$/.test(name)) {
    add(`${name}ju`, `${name}jar`, `${name}r`, `${name}i`, `${name}ar`, `${name}u`);
  }

  // Anna, Önnu; Agla, Öglu; Halldóra, Halldóru; Baltasar is caught above.
  if (last === 'a') {
    const stem = name.slice(0, -1);
    add(`${stem}u`);
    const rounded = shiftLast(stem, 'a', 'ö');
    if (rounded) add(`${rounded}u`);
  }
  // Ari, Ara; Helgi, Helga; Skúli, Skúla.
  if (last === 'i') add(`${name.slice(0, -1)}a`, `${name.slice(0, -1)}ja`);

  // Sigurður, Sigurð, Sigurði, Sigurðar; Dagur, Dag, Degi, Dags; Hjörtur, Hirti, Hjartar;
  // Baldur, Baldri; Unnur, Unni, Unnar.
  if (name.endsWith('ur')) {
    const stem = name.slice(0, -2);
    add(stem, `${stem}ri`, `${stem}rar`, `${stem}u`);
    for (const form of shifted(stem)) add(`${form}i`, `${form}ar`, `${form}s`, `${form}jar`);
  }
  // Birgir, Birgi, Birgis; Sverrir, Sverri.
  if (name.endsWith('ir')) add(name.slice(0, -1), `${name.slice(0, -1)}s`);
  // Snær, Snæ, Snævi, Snævar; Freyr, Frey, Freys; Már, Má, Más.
  if (/[áéíóúýæöy]r$/.test(name)) {
    const stem = name.slice(0, -1);
    add(stem, `${stem}s`, `${stem}i`, `${stem}vi`, `${stem}var`);
  }
  // Steinn, Stein; Óðinn, Óðin, Óðni; Kristinn, Kristni; Egill, Agli; Jökull, Jökli; Páll, Pál.
  if (/nn$|ll$/.test(name)) {
    const short = name.slice(0, -1);
    add(short, `${short}i`, `${short}s`, `${short}ar`);
    if (/[aiu]..$/.test(name)) {
      for (const stem of shifted(name.slice(0, -3))) add(`${stem}${last}i`);
    }
  }
  // Hrafnkell, Hrafnkatli; Ketill, Katli.
  if (name.endsWith('kell')) {
    const stem = name.slice(0, -4);
    add(`${stem}kel`, `${stem}kels`, `${stem}katli`, `${stem}keli`);
  }
  return [...forms];
}
