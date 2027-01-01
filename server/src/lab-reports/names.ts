/**
 * Taking people's names out of a report before it is sent to Claude, and putting them back in the
 * answer.
 *
 * The names come from the sign-in and from what the student typed, so nothing has to be guessed to
 * find them. Each is looked for in every case form it can take (`case-forms.ts`) and replaced with
 * a label: `[Höfundur]`, `[Félagi 1]`. What the server still notices afterwards, a kennitala, an
 * address, a phone number or somebody's name, is shown to the student, and the report is not sent
 * until they have said what each one is.
 *
 * Which label stands for whom is held in memory while the one report is read, and nowhere else.
 */

import { caseForms } from './case-forms.js';
import { NAMES, NAMES_AND_WORDS } from './common-names.js';
import { identifiersIn, isIdentifier } from './identifiers.js';
import { squash } from './quotes.js';

/** A person to hide, and the label that takes the place of the name. */
export interface Person {
  label: string;
  /** The names the person goes by: as typed, and as the sign-in has it. */
  names: string[];
}

/** One stretch of the text that is hidden. */
export interface Mark {
  start: number;
  end: number;
  label: string;
  /** What stood there, put back in a quote of the answer. */
  written: string;
}

/** Something that still looks like it points to a person. */
export interface Leftover {
  kind: 'kennitala' | 'email' | 'phone' | 'name';
  text: string;
  /** The words around it, so that the student can see where it is. */
  around: string;
}

const LETTER = /\p{L}/u;

/** Without its accents, so that „Jonsdottir“ is found as „Jónsdóttir“. One character stays one. */
function bare(character: string): string {
  const lower = character.toLocaleLowerCase('is');
  if (lower === 'ð') return 'd';
  return lower.normalize('NFD').replace(/\p{M}+/gu, '')[0] ?? lower[0] ?? '';
}
const bareWord = (word: string) => Array.from(word, bare).join('');

/** The parts of a name: „Anna K. Jóns-Olsen (2.X)“ gives anna, jóns, olsen. */
export function nameParts(name: string): string[] {
  return (
    name
      .normalize('NFC')
      .replace(/\([^)]*\)/g, ' ')
      .match(/\p{L}+/gu) ?? []
  ).filter((part) => part.length > 1);
}

/** One word of the text. */
interface Word {
  start: number;
  end: number;
  text: string;
}

/** The words of a text. One with a capital in its middle (HöfundurSýna) is two that ran together. */
function wordsOf(text: string, keep: (word: string) => boolean = () => false): Word[] {
  const words: Word[] = [];
  for (const { index, 0: whole } of text.matchAll(/\p{L}+/gu)) {
    const parts = keep(whole)
      ? [whole]
      : (whole.match(/\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\p{L}/gu) ?? []);
    let start = index;
    for (const part of parts) {
      words.push({ start, end: start + part.length, text: part });
      start += part.length;
    }
  }
  return words;
}

/** A form this long is a name wherever it stands: in small letters, or broken over two lines. */
const LONG = 8;
/** A name written without its accents is taken for one alone only from this length on. */
const MIN_BARE = 5;

interface Look {
  person: number;
  part: number;
}

/** The forms to look for, once for a whole report. */
interface Lookup {
  people: Person[];
  exact: Map<string, Look[]>;
  plain: Map<string, Look[]>;
  /** Whole names and long parts, with letters alone: found through spaces, hyphens and line ends. */
  run: Map<string, number>;
}

function lookupFor(people: Person[]): Lookup {
  const lookup: Lookup = { people, exact: new Map(), plain: new Map(), run: new Map() };
  const note = (map: Map<string, Look[]>, key: string, look: Look) => {
    const at = map.get(key);
    if (!at) map.set(key, [look]);
    else if (!at.some((one) => one.person === look.person && one.part === look.part)) at.push(look);
  };
  people.forEach((person, index) => {
    // The same part in two spellings of one name, as the student typed it and as the sign-in has
    // it, is one part.
    const parts = [
      ...new Set(person.names.flatMap(nameParts).map((part) => part.toLocaleLowerCase('is'))),
    ];
    const forms = parts.map((part) => {
      const made = caseForms(part);
      // „Thorsteinn“ and „Aegir“, as they are written on a keyboard with no þ or æ.
      return made.flatMap((form) =>
        /[þæ]/.test(form) ? [form, form.replace(/þ/g, 'th').replace(/æ/g, 'ae')] : [form]
      );
    });
    forms.forEach((made, part) => {
      for (const form of made) {
        note(lookup.exact, form, { person: index, part });
        note(lookup.plain, bareWord(form), { person: index, part });
        if (form.length >= LONG && !lookup.run.has(bareWord(form))) {
          lookup.run.set(bareWord(form), index);
        }
      }
    });
    for (const name of person.names) {
      const own = nameParts(name).map((part) => parts.indexOf(part.toLocaleLowerCase('is')));
      own.forEach((before, at) => {
        for (const after of own.slice(at + 1)) {
          for (const one of forms[before]) {
            for (const other of forms[after]) {
              const whole = bareWord(one + other);
              if (whole.length >= LONG && !lookup.run.has(whole)) lookup.run.set(whole, index);
            }
          }
        }
      });
    }
  });
  return lookup;
}

interface Hit {
  start: number;
  end: number;
  looks: Look[];
  /** A short or unaccented word counts only beside another part of the same name. */
  strong: boolean;
}

/** Two letters are a name only where they are no element: „Bo“ is somebody, „Li“ is mostly lithium. */
const ELEMENTS = new Set(
  (
    'ac ag al am ar as at au ba be bh bi bk br ca cd ce cf cl cm cn co cr cs cu db ds dy er es eu ' +
    'fe fl fm fr ga gd ge he hf hg ho hs in ir kr la li lr lu lv mc md mg mn mo mt na nb nd ne nh ' +
    'ni no np og os pa pb pd pm po pr pt pu ra rb re rf rg rh rn ru sb sc se sg si sm sn sr ta tb ' +
    'tc te th ti tl tm ts xe yb zn zr'
  ).split(' ')
);

/**
 * What may stand between two parts of one name: spaces, a line end, a hyphen, an initial, or a
 * middle name that was not typed (Sýna Björk Dæmisdóttir, where only Sýna Dæmisdóttir was).
 */
const BETWEEN =
  /^[\s\u00a0\u00ad.\-‐‑–]*(?:\p{Lu}\.?[\s\u00a0]*|(?:\p{Lu}\p{L}+[\s\u00a0]+){1,2})?$/u;

/** Hits on single words, joined where they are parts of one person's name. */
function wordHits(text: string, lookup: Lookup): Hit[] {
  const joined: {
    start: number;
    end: number;
    looks: Look[];
    used: Set<number>;
    strong: boolean;
  }[] = [];
  // „McDonald“ is one word where somebody is called that.
  const known = (word: string) => lookup.plain.has(bareWord(word));
  for (const word of wordsOf(text, known)) {
    const lower = word.text.toLocaleLowerCase('is');
    const exact = lookup.exact.get(lower);
    const looks = exact ?? lookup.plain.get(bareWord(word.text));
    if (!looks) continue;
    const strong = /^\p{Lu}/u.test(word.text)
      ? (word.text.length > 2 || !ELEMENTS.has(lower)) &&
        (exact !== undefined || word.text.length >= MIN_BARE)
      : // In small letters only what is no word besides: „með önnu“, but not „við prófum“.
        exact !== undefined && lower.length > 3 && wordLike.get(lower) === 'name';
    const last = joined.at(-1);
    if (last && BETWEEN.test(text.slice(last.end, word.start))) {
      // The same person still, in a part of the name that has not come yet.
      const same = looks.filter((look) => last.looks.some((one) => one.person === look.person));
      const fresh = same.filter((look) => !last.used.has(look.part));
      if (fresh.length > 0) {
        last.end = word.end;
        last.looks = last.looks.filter((one) => fresh.some((look) => look.person === one.person));
        last.used.add(fresh[0].part);
        last.strong ||= strong;
        continue;
      }
    }
    joined.push({ ...word, looks, used: new Set([looks[0].part]), strong });
  }
  return joined;
}

/** Hits on a whole name or a long part of one, through whatever breaks it up. */
function runHits(text: string, lookup: Lookup): Hit[] {
  let letters = '';
  const at: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    if (!LETTER.test(text[index])) continue;
    letters += bare(text[index]);
    at.push(index);
  }
  const upper = (index: number) => /\p{Lu}/u.test(text[index] ?? '');
  const letter = (index: number) => LETTER.test(text[index] ?? '');
  const hits: Hit[] = [];
  for (const [form, person] of lookup.run) {
    for (let from = letters.indexOf(form); from !== -1; from = letters.indexOf(form, from + 1)) {
      const first = at[from];
      const last = at[from + form.length - 1];
      // Not the middle of a longer word: Kristján in Kristjánsson. A capital begins a new word.
      if (letter(first - 1) && !(upper(first) && !upper(first - 1))) continue;
      if (letter(last + 1) && !(upper(last + 1) && !upper(last))) continue;
      const broken = text.slice(first, last + 1).match(/[^\p{L}]+/gu) ?? [];
      if (!broken.every((gap) => /^[\s\u00a0\u00ad.\-‐‑–]{1,4}$/.test(gap))) continue;
      hits.push({ start: first, end: last + 1, looks: [{ person, part: -1 }], strong: true });
    }
  }
  return hits;
}

/** Every place where one of the people is named. */
function findNames(text: string, lookup: Lookup): Mark[] {
  const hits = [...wordHits(text, lookup), ...runHits(text, lookup)]
    .filter((hit) => hit.strong)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const marks: Mark[] = [];
  for (const hit of hits) {
    const last = marks.at(-1);
    if (last && hit.start < last.end) {
      if (hit.end > last.end) last.end = hit.end;
      continue;
    }
    marks.push({
      start: hit.start,
      end: hit.end,
      label: lookup.people[hit.looks[0].person].label,
      written: '',
    });
  }
  for (const mark of marks) mark.written = text.slice(mark.start, mark.end);
  return marks;
}

/** Every place where a text stands word for word, whatever spaces or line ends are inside it. */
function findExactly(text: string, wanted: string[], label: string): Mark[] {
  const marks: Mark[] = [];
  for (const one of wanted) {
    const pieces = one.trim().split(/\s+/).filter(Boolean);
    if (pieces.length === 0) continue;
    const pattern = pieces
      .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('\\s+');
    // A number can stand right beside a word, as in „kt010203-2089“. Only more digits make it another.
    const before = /^\p{L}/u.test(pieces[0]) ? '(?<![\\p{L}\\p{N}])' : '(?<!\\p{N})';
    const after = /\p{L}$/u.test(pieces.at(-1)!) ? '(?![\\p{L}\\p{N}])' : '(?!\\p{N})';
    const alone = `${before}${pattern}${after}`;
    // An address is the same in any case; „Berg“ the name and „berg“ the rock are not.
    for (const match of text.matchAll(new RegExp(alone, label === COVERED ? 'giu' : 'gu'))) {
      marks.push({
        start: match.index,
        end: match.index + match[0].length,
        label,
        written: match[0],
      });
    }
  }
  return marks;
}

/** Marks in order, none over another. The one that begins first is kept, and the longer of two. */
function inOrder(marks: Mark[]): Mark[] {
  const kept: Mark[] = [];
  for (const mark of [...marks].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (mark.start >= (kept.at(-1)?.end ?? 0)) kept.push(mark);
  }
  return kept;
}

/** Everything to hide in a report, made ready once for all its pages. */
export interface Hiding {
  people: Person[];
  /** Words the student said to hide when they were asked. */
  also: string[];
  /** Words the student said may stand. */
  fine: string[];
  lookup: Lookup;
}

export function hidingFor(people: Person[], also: string[] = [], fine: string[] = []): Hiding {
  // A kennitala or an address is hidden as it stands. A name is hidden in its other cases too.
  const names = also.filter((one) => !isIdentifier(one));
  const lookup = lookupFor(
    names.length > 0
      ? [...people, ...names.map((name) => ({ label: SOMEBODY, names: [name] }))]
      : people
  );
  return { people, also, fine, lookup };
}

/** Every stretch of a text to hide, in order. */
export function marksIn(text: string, hiding: Hiding): Mark[] {
  return inOrder([
    ...findNames(text, hiding.lookup),
    ...findExactly(text, hiding.also.filter(isIdentifier), COVERED),
    ...findExactly(
      text,
      hiding.also.filter((one) => !isIdentifier(one)),
      SOMEBODY
    ),
  ]);
}

/** Where a label stands in a text, with what it took the place of. */
export interface Place {
  label: string;
  written: string;
  /** The letters and digits next to it, to tell one place from another with the same label. */
  before: string;
  after: string;
}

/** The text with each mark's label in its place, in brackets. */
export function hide(text: string, marks: Mark[]): { text: string; places: Place[] } {
  let hidden = '';
  let at = 0;
  const spans: { start: number; end: number; mark: Mark }[] = [];
  for (const mark of marks) {
    hidden += text.slice(at, mark.start);
    spans.push({ start: hidden.length, end: hidden.length + mark.label.length + 2, mark });
    hidden += `[${mark.label}]`;
    at = mark.end;
  }
  hidden += text.slice(at);
  return {
    text: hidden,
    places: spans.map(({ start, end, mark }) => ({
      label: mark.label,
      written: mark.written.replace(/\s+/g, ' ').trim(),
      ...beside(hidden, start, end),
    })),
  };
}

/** How many letters and digits on each side of a label are compared. */
const BESIDE = 24;
const beside = (text: string, start: number, end: number) => ({
  before: squash(text.slice(Math.max(0, start - 4 * BESIDE), start)).slice(-BESIDE),
  after: squash(text.slice(end, end + 4 * BESIDE)).slice(0, BESIDE),
});

/** How many characters two strings share from the start. */
function shared(a: string, b: string): number {
  let count = 0;
  while (count < a.length && count < b.length && a[count] === b[count]) count += 1;
  return count;
}
const backwards = (text: string) => Array.from(text).reverse().join('');

/** A label in the answer. „Félagi 1“ can be nothing else, so it needs no brackets. */
const LABEL = /\[([^[\]\n]{1,20})\]|(?<!\p{L})(F[ée]lagi \d+)(?!\p{N})/gu;

/**
 * A quote from the report with the names back in it, as they stood there.
 *
 * A name is written in more than one case in a report, so each label gets back the form it hid at
 * the place whose neighbouring words are most like the ones in the quote.
 */
export function restoreQuote(quote: string, places: Place[]): string {
  return quote.replace(LABEL, (whole, bracketed: string | undefined, bareLabel, at: number) => {
    const label = bracketed ?? (bareLabel as string);
    const here = beside(quote, at, at + whole.length);
    let best: { place: Place; likeness: number } | undefined;
    for (const place of places) {
      if (place.label !== label) continue;
      const likeness =
        shared(backwards(place.before), backwards(here.before)) + shared(place.after, here.after);
      if (!best || likeness > best.likeness) best = { place, likeness };
    }
    return best ? best.place.written : whole;
  });
}

/**
 * A comment of the answer without labels. Claude is told to name nobody in one, so this is for
 * when it does all the same: a partner gets their name back, and any other label is read as a word.
 */
export function restoreComment(comment: string, people: Person[]): string {
  return comment
    .replace(/\[?F[ée]lag[ia] (\d+)\]?/gu, (whole, number: string) => {
      const person = people.find((one) => one.label === partnerLabel(Number(number)));
      return person?.names[0] ?? whole;
    })
    .replace(/\[(Höfundur|Kennari|Nafn|Falið)\]/gu, (_whole, label: string) =>
      label.toLocaleLowerCase('is')
    );
}

/** The labels. They are Icelandic, since they stand in an Icelandic text. */
export const AUTHOR = 'Höfundur';
export const TEACHER = 'Kennari';
/** A name the server noticed and the student said to hide. */
export const SOMEBODY = 'Nafn';
/** A kennitala, an address or a number. */
export const COVERED = 'Falið';
export const partnerLabel = (number: number) => `Félagi ${number}`;

// --- What is left ---------------------------------------------------------------------------

/** Kristjánsson, Dæmisdóttir: a father's or mother's name in the genitive and the word for a child. */
const PATRONYMIC = /^\p{Lu}\p{Ll}{2,}(?:(?:s|ar|u|a)(?:son|syni|sonar)|d[óo]ttir|d[óo]ttur)$/u;
/** The publisher of the school's textbook, and a scientist, who end the same way. */
const NOT_STUDENTS = new Set(['pearson', 'poisson']);
/** Words a school puts in the name of an account, which are no part of anybody's own. */
export const NOT_A_NAME =
  /(?<!\p{L})(?:nemandi|nemendur|kennari|kennarar|starfsma[ðd]ur|kvenno|kvenn[óo]|kvennask[óo]linn|kvsk)(?!\p{L})/giu;
/** A word that says a person's name comes next. */
const NAMING =
  /(?<!\p{L})(?:samstarfs(?:f[óo]lk|menn|ma[ðd]ur|a[ðd]ilar?|f[ée]lag(?:ar|i))|h[óo]pf[ée]lag(?:ar|i)|f[ée]lag(?:ar|i)|h[öo]fund(?:ur|ar)|nafn|n[öo]fn|unni[ðd] me[ðd]|vann me[ðd]|unnum me[ðd]|kennari|h[óo]pur)(?:\s*:\s*|[ \u00a0]+)/giu;

const wordLike = new Map<string, 'name' | 'word'>();
for (const name of NAMES_AND_WORDS) for (const form of caseForms(name)) wordLike.set(form, 'word');
for (const name of NAMES) for (const form of caseForms(name)) wordLike.set(form, 'name');

/** Whether the word at `start` begins a sentence, a line or a cell, where any word has a capital. */
function opens(text: string, start: number): boolean {
  const before = text
    .slice(0, start)
    .replace(/[\s"„“”»«(]+$/u, (gap) => (/\n/.test(gap) ? '\n' : ''));
  return before === '' || /[.:!?\n•\-–|\]]$/.test(before);
}

/**
 * What still looks like it points to somebody, once the marks are hidden.
 *
 * @param fine what the student has already looked at and said may stand
 */
export function leftovers(text: string, marks: Mark[], fine: string[] = []): Leftover[] {
  const allowed = new Set(fine.map((one) => squeeze(one)));
  const found = new Map<string, Leftover>();
  const hidden = (start: number, end: number) =>
    marks.some((mark) => start < mark.end && end > mark.start);
  const add = (kind: Leftover['kind'], start: number, end: number) => {
    const words = text.slice(start, end);
    const key = squeeze(words);
    if (allowed.has(key) || found.has(key)) return;
    found.set(key, { kind, text: words.replace(/\s+/g, ' '), around: around(text, start, end) });
  };

  const people: { start: number; end: number }[] = [];
  const words = wordsOf(text);
  // Gunnar, and GUNNAR on a title page.
  const capital = (word: Word | undefined) =>
    word !== undefined && /^\p{Lu}(?:\p{Ll}|\p{Lu}+$)/u.test(word.text);
  /** From one word on to the last capitalised one that follows it with only a space between. */
  const whole = (at: number): [number, number] => {
    let to = at;
    while (
      capital(words[to + 1]) &&
      !hidden(words[to + 1].start, words[to + 1].end) &&
      /^[ \u00a0]$/.test(text.slice(words[to].end, words[to + 1].start))
    ) {
      to += 1;
    }
    return [words[at].start, words[to].end];
  };
  // Kai Chen, where only „Kai“ was typed: the surname is left beside the first name that was hidden.
  // Björk Dæmisdóttir, where only „Sýna Dæmisdóttir“ was: the first name is, before the patronymic.
  const named = namedPlaces(text);
  const withoutLast = new Set<number>();
  const withoutFirst = new Set<number>();
  for (const mark of marks) {
    const parts = mark.label === COVERED ? [] : nameParts(mark.written);
    if (parts.length === 0) continue;
    if (!isPatronymic(parts.at(-1)!)) withoutLast.add(mark.end);
    if (isPatronymic(parts[0])) withoutFirst.add(mark.start);
  }
  const isSpace = (index: number) => /[ \u00a0]/.test(text[index] ?? '');
  let reached = 0;
  words.forEach((word, at) => {
    if (word.start < reached || !capital(word) || hidden(word.start, word.end)) return;
    const lower = word.text.toLocaleLowerCase('is');
    const kind = wordLike.get(lower);
    if (word.text.replace(NOT_A_NAME, '') === '') return;
    const somebody =
      named.has(word.start) ||
      (withoutLast.has(word.start - 1) && isSpace(word.start - 1)) ||
      (withoutFirst.has(word.end + 1) && isSpace(word.end)) ||
      (kind === 'name' && lower.length > 2) ||
      (kind === 'word' && !opens(text, word.start)) ||
      isPatronymic(word.text);
    if (!somebody) return;
    // A first name together with the patronymic after it, as one thing to answer for.
    let from = at;
    if (isPatronymic(word.text) || withoutFirst.has(word.end + 1)) {
      while (
        capital(words[from - 1]) &&
        words[from - 1].start >= reached &&
        !hidden(words[from - 1].start, words[from - 1].end) &&
        /^[ \u00a0]$/.test(text.slice(words[from - 1].end, words[from].start))
      ) {
        from -= 1;
      }
    }
    const [start, end] = whole(from);
    reached = end;
    people.push({ start, end });
  });

  const numbers = identifiersIn(text, [...marks, ...people]);
  for (const { kind, start, end } of numbers) {
    // An address with the name in it covered still has the rest of it, so it is asked about whole.
    if (!marks.some((mark) => mark.start <= start && mark.end >= end)) add(kind, start, end);
  }
  for (const { start, end } of people) {
    // A name inside an address is answered for with the address.
    if (!numbers.some((one) => start < one.end && end > one.start)) add('name', start, end);
  }
  return [...found.values()];
}

const isPatronymic = (word: string) => {
  const small = word.toLocaleLowerCase('is');
  return PATRONYMIC.test(word[0] + small.slice(1)) && !NOT_STUDENTS.has(small);
};

/** Where a name should come: right after „Samstarfsfólk:“, and after each comma and „og“ that follow. */
function namedPlaces(text: string): Set<number> {
  const starts = new Set<number>();
  for (const match of text.matchAll(NAMING)) {
    let at = match.index + match[0].length;
    for (;;) {
      const name = /^\p{Lu}\p{L}+(?:[ \u00a0]\p{Lu}[\p{L}.]*)*/u.exec(text.slice(at, at + 80));
      if (!name) break;
      starts.add(at);
      at += name[0].length;
      const next = /^\s*(?:,|og|&|\/)\s*(?:og\s+)?/u.exec(text.slice(at, at + 12));
      if (!next) break;
      at += next[0].length;
    }
  }
  return starts;
}

const squeeze = (text: string) => text.toLocaleLowerCase('is').replace(/\s+/g, ' ').trim();

/** The stretch around a place in the text, on one line and cut at a word. */
function around(text: string, start: number, end: number): string {
  const before = text.slice(Math.max(0, start - 40), start);
  const after = text.slice(end, end + 40);
  return `${start > 40 ? before.replace(/^\S*\s/, '…') : before}${text.slice(start, end)}${
    end + 40 < text.length ? after.replace(/\s\S*$/, '…') : after
  }`
    .replace(/\s+/g, ' ')
    .trim();
}
