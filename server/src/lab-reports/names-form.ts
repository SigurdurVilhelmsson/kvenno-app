/**
 * The names a request says to hide: the form's `names` field, a piece of JSON.
 *
 *   {
 *     "author":   "…",        who wrote the report; required
 *     "partners": ["…"],      who they worked with; empty for somebody who worked alone
 *     "hide":     ["…"],      what the server noticed in an earlier try, to be hidden too
 *     "fine":     ["…"],      and what of it may stand
 *     "absent":   ["…"]       names above that are not in the report, which the sender has seen
 *   }
 */

import type { VerifiedUser } from '../lib/auth.js';
import {
  AUTHOR,
  hidingFor,
  nameParts,
  partnerLabel,
  TEACHER,
  type Hiding,
  type Person,
} from './names.js';

export interface AskedNames {
  hiding: Hiding;
  /** The author and the partners, whose names should be in the report. */
  expected: Person[];
  /** The labels of those the sender knows are not in it. */
  absent: Set<string>;
}

/** Room for a long name or an address, and for more things to answer for than a report holds. */
const LONGEST = 120;
const MOST_PARTNERS = 8;
const MOST_ANSWERS = 100;

function strings(value: unknown, most: number): string[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > most) return undefined;
  const read: string[] = [];
  for (const one of value) {
    if (typeof one !== 'string' || one.length > LONGEST) return undefined;
    const text = one.normalize('NFC').replace(/\s+/g, ' ').trim();
    if (text !== '') read.push(text);
  }
  return read;
}

/** Words a school puts in the name of an account, which are no part of anybody's own. */
const NOT_A_NAME =
  /(?<!\p{L})(?:nemandi|nemendur|kennari|kennarar|starfsma[ðd]ur|kvenno|kvenn[óo]|kvennask[óo]linn|kvsk)(?!\p{L})/giu;

/** A name without them, and without the brackets or the dash they leave behind. */
const withoutSchool = (name: string) =>
  name
    .replace(NOT_A_NAME, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,|–-]+|[\s,|–-]+$/g, '');

/** The name of the account somebody is signed in with. */
function signedInName(user: VerifiedUser | undefined): string {
  return withoutSchool((user?.name ?? '').normalize('NFC')).slice(0, LONGEST);
}

/**
 * @param teacher whether the one signed in is a teacher, whose own name is then not the author's
 * @returns       undefined where the field is missing or says nothing usable
 */
export function readNames(
  field: unknown,
  user: VerifiedUser | undefined,
  teacher: boolean
): AskedNames | undefined {
  if (typeof field !== 'string') return undefined;
  let form: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(field);
    if (typeof parsed !== 'object' || parsed === null) return undefined;
    form = parsed as Record<string, unknown>;
  } catch {
    return undefined;
  }
  // The page fills in the author's name from the account, so it can carry the school's words too.
  const author = withoutSchool(strings([form.author], 1)?.[0] ?? '');
  const partners = strings(form.partners, MOST_PARTNERS);
  const also = strings(form.hide, MOST_ANSWERS);
  const fine = strings(form.fine, MOST_ANSWERS);
  const absent = strings(form.absent, MOST_PARTNERS + 1);
  if (!author || !partners || !also || !fine || !absent) return undefined;
  if (![author, ...partners].every((name) => nameParts(name).length > 0)) return undefined;

  const own = signedInName(user);
  const expected: Person[] = [
    { label: AUTHOR, names: teacher || !own ? [author] : [author, own] },
    ...partners.map((name, index) => ({ label: partnerLabel(index + 1), names: [name] })),
  ];
  const people = teacher && own ? [...expected, { label: TEACHER, names: [own] }] : expected;
  return {
    hiding: hidingFor(people, also, fine),
    expected,
    absent: new Set(
      expected.filter((person) => absent.includes(person.names[0])).map((person) => person.label)
    ),
  };
}
