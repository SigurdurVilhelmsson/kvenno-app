/**
 * Finding the numbers and addresses that point to one person: a kennitala, a phone number, an
 * email address.
 *
 * Nobody types these in beforehand, so they are known by their shape, and a shape can be written in
 * many ways: `010203-2089`, `010203 - 2089`, over two lines. What is found here is only shown to the
 * student, who says whether it is to be hidden. So the patterns take too much rather than too little,
 * as long as they leave the numbers of an ordinary report alone.
 */

export interface Identifier {
  kind: 'kennitala' | 'email' | 'phone';
  start: number;
  end: number;
}

/** One space, a line end or a soft hyphen. */
const S = '[\\s\\u00ad]';
/** A hyphen as a keyboard, a word processor or an equation editor writes it, with spaces or not. */
const DASH = `${S}{0,3}[-\\u2010-\\u2015\\u2212]${S}{0,3}`;
/** Spaces on one line, as between two cells of a table or the halves of a number. */
const SPACE = '[^\\S\\n]';
/** Not the tail of a longer number, and not the decimals of one. */
const FROM = '(?<!\\d|\\d[,.])';
const TO = '(?!\\d|[,.]\\d)';

const DAY = '(?:0[1-9]|[12]\\d|3[01])';
const MONTH = '(?:0[1-9]|1[0-2])';
/** Three digits and the one that gives the century: 8, 9 or 0. */
const TAIL = '\\d{3}[089]';

/** „Kt.“ or „kennitala“ a little way before. */
const CALLED = '(?<=(?<!\\p{L})(?:kt|kennit(?:ala|[öo]lu|[öo]lur))(?!\\p{L})[^\\d]{0,30})';
/** What can stand between two digits of it, in a form with a box for each too. */
const BREAK = '[\\s./\\u00ad\\u2010-\\u2015\\u2212-]{0,3}';

const KENNITALA = [
  // The date must be one, or any ten digits would do. 010203/2089 and 010203--2089 are met too.
  `${FROM}${DAY}${MONTH}\\d{2}(?:${DASH}|${S}{0,3}|/|--)${TAIL}${TO}`,
  // 01.02.03-2089, 1.2.2003-2089
  `${FROM}${DAY}[./ ]${MONTH}[./ ](?:\\d{2}|\\d{4})${DASH}${TAIL}${TO}`,
  `${FROM}[1-9][./][1-9][./](?:\\d{2}|\\d{4})${DASH}${TAIL}${TO}`,
  // A kerfiskennitala begins with 8 or 9 and holds no date of birth.
  `${FROM}[89]\\d{5}(?:${DASH}|${SPACE}?)\\d{4}${TO}`,
  // After a word that says what it is, whatever it looks like. The birth date alone counts too.
  `${CALLED}\\d(?:${BREAK}\\d){9}(?!\\d)`,
  `${CALLED}\\d{6}(?!\\d)`,
];

/** Seven digits: 555 1234, 555-1234, 555 12 34. */
const SEVEN = `\\d{3}(?:${DASH}|${SPACE}{0,2})\\d{2}${SPACE}?\\d{2}(?!\\d)`;
/** A number with one of these after it is a measurement. */
const NO_UNIT =
  '(?!\\s?(?:[°%·×]|(?:[mckMµn]?(?:g|m|L|l|J|K|C|V|A|M|s)|k?Pa|m?m[oó]l|atm|bar|rpm|k?Hz|mmHg|mín|klst|kr)(?![\\p{L}])))';

const PHONE = [
  // +354 555 1234, (+354) 555-1234, 00354 5551234, 354 555 1234
  `(?<![\\d,.])\\(?(?:\\+|00)${SPACE}?354\\)?(?:${DASH}|${SPACE}{0,3})${SEVEN}`,
  `${FROM}354(?:${DASH}|${SPACE})${SEVEN}`,
  // 555-1234. Without the hyphen it could be two cells of a table.
  `${FROM}[4-8]\\d{2}${DASH}\\d{4}${TO}${NO_UNIT}`,
  // After a word that says what it is, or a telephone.
  `(?<=(?:(?<!\\p{L})\\p{L}{0,8}s[íi]m(?:i|a|inn|ann|anum|an[úu]mer(?:i[ðn]?)?|anr)(?!\\p{L})` +
    `|(?<!\\p{L})(?:gsm|tel|tlf|mobile|phone)(?!\\p{L})|[\\u260e\\u2706\\u{1f4de}\\u{1f4f1}])[^\\d+]{0,25})${SEVEN}`,
  // „s.“ is also a page or a second, so the number must look like one.
  `(?<=(?<!\\p{L})[hv]?s[.:]\\s{0,3}:?\\s{0,3})\\d{3}(?:${DASH}|${SPACE}{0,2})\\d{4}(?!\\d)`,
];
/** Of another country: +48 123 456 789. How many digits there are is counted afterwards. */
const ABROAD = /(?<![\d\p{L}])\+\d{1,3}(?:[^\S\n.-]?[.-]?\(?\d{2,4}\)?){2,5}(?!\d|[,.]\d)/gu;
/** 555 1234 or 5551234 with nothing to say what it is: one only when it stands near a name. */
const BARE = new RegExp(`${FROM}[4-8]\\d{2}${SPACE}?\\d{4}${TO}${NO_UNIT}`, 'gu');
const NEAR = 60;

/** „(at)“ and „[at]“ are written for „@“ to hide an address from robots. */
const AT = '(?:@|[(\\[]\\s?at\\s?[)\\]])';
const BEFORE_AT = '[\\p{L}\\d._%+-]{1,64}';
const EMAIL = new RegExp(
  // syna@daemi.is, with spaces or a line end inside it, and a line end after a hyphen in the name
  `(?:${BEFORE_AT}-\\n)?${BEFORE_AT}\\s{0,2}${AT}\\s{0,2}\\p{L}[\\p{L}\\d-]*(?:\\.[\\p{L}\\d-]+)+` +
    // @syna, and an address that is cut short
    `|(?:${BEFORE_AT})?@\\p{L}[\\p{L}\\d._-]*`,
  'giu'
);

const NUMBERS: [Identifier['kind'], RegExp][] = [
  ...KENNITALA.map((one): [Identifier['kind'], RegExp] => ['kennitala', new RegExp(one, 'giu')]),
  ...PHONE.map((one): [Identifier['kind'], RegExp] => ['phone', new RegExp(one, 'giu')]),
];

/** Whether something to hide is hidden as it stands. A name is hidden in its other cases too. */
export const isIdentifier = (text: string): boolean => /[\d@]|[([]\s?at\s?[)\]]/i.test(text);

/**
 * Every kennitala, address and phone number in a text, in order, none over another.
 *
 * @param people where somebody is named, since a number beside a name is likely theirs
 */
export function identifiersIn(
  text: string,
  people: { start: number; end: number }[] = []
): Identifier[] {
  const found: Identifier[] = [];
  const add = (kind: Identifier['kind'], match: RegExpMatchArray) => {
    const lead = match[0].length - match[0].trimStart().length;
    const start = match.index! + lead;
    const end = match.index! + match[0].trimEnd().length;
    if (!found.some((one) => start < one.end && end > one.start)) found.push({ kind, start, end });
  };
  for (const match of text.matchAll(EMAIL)) add('email', match);
  for (const [kind, pattern] of NUMBERS)
    for (const match of text.matchAll(pattern)) add(kind, match);
  for (const match of text.matchAll(ABROAD)) {
    const digits = match[0].replace(/\D/g, '').length;
    if (digits >= 9 && digits <= 15) add('phone', match);
  }
  for (const match of text.matchAll(BARE)) {
    const end = match.index + match[0].length;
    if (people.some((one) => match.index - one.end <= NEAR && one.start - end <= NEAR)) {
      add('phone', match);
    }
  }
  return found.sort((a, b) => a.start - b.start);
}
