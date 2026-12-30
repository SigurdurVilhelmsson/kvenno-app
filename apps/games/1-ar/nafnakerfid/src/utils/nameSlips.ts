import { TYPE_PATTERNS, foldLetters, type NamingChallenge } from '../data/challenges';
import { editDistance } from './editDistance';

/**
 * What a wrong first try at a typed name is told (part 2): the first thing
 * that is wrong with it, never the name. The second wrong try prints the name,
 * so these are for the try in between, and `name-slips.test.ts` holds that
 * none of them contains the answer.
 *
 * Everything is read off the answer as typed, with case, spaces and Icelandic
 * letters folded away, so a slip is found however the name was spelled.
 */

const GREEK = ['mónó', 'dí', 'trí', 'tetra', 'penta', 'hexa', 'hepta', 'okta'].map(foldLetters);

/** `(II)`, `(iv)`: a Roman numeral in brackets, as the name of a variable-charge metal has it. */
const ROMAN = /\(\s*([ivx]+)\s*\)/i;

function startsWithGreek(folded: string): boolean {
  return GREEK.some((prefix) => folded.startsWith(prefix));
}

const ROMAN_NOT_HERE =
  'Rómversk tala á aðeins við um málma sem geta haft fleiri en eina hleðslu. Þessi málmur hefur alltaf sömu hleðslu.';
const GREEK_NOT_HERE =
  'Grísk forskeyti eru ekki notuð í jónaefnum, hversu margar sem jónirnar eru.';
const ONE_LETTER = 'Næstum því: einn stafur passar ekki. Farðu yfir stafsetninguna.';

export function nameSlip(challenge: NamingChallenge, answer: string): string {
  const typed = foldLetters(answer);
  const right = foldLetters(challenge.correctName);
  const roman = ROMAN.exec(answer)?.[1].toUpperCase() ?? null;
  const fallback = `Nafnið fylgir ekki mynstrinu: ${TYPE_PATTERNS[challenge.type]}.`;
  const nearly = editDistance(typed, right) === 1 ? ONE_LETTER : fallback;

  if (challenge.type === 'molecular') {
    if (typed.startsWith(foldLetters('mónó'))) return 'Fyrra frumefnið fær ekki forskeytið mónó-.';
    if (roman)
      return 'Rómverskar tölur eru ekki notaðar í sameindaefnum. Fjöldi atóma er sýndur með grískum forskeytum.';
    const first = foldLetters(challenge.prefix1 ?? '');
    const second = foldLetters(challenge.prefix2 ?? '');
    if (first ? !typed.startsWith(first) : startsWithGreek(typed))
      return first
        ? 'Forskeytið á fyrra frumefninu passar ekki við fjölda atóma þess í formúlunni.'
        : 'Af fyrra frumefninu er aðeins eitt atóm, svo það fær ekkert forskeyti.';
    // A prefix may drop its last vowel before `oxíð`, so only its stem is looked for.
    const stem = second.length > 3 ? second.slice(0, -1) : second;
    if (stem && !typed.slice(first.length).includes(stem))
      return 'Forskeytið á seinna frumefninu passar ekki við fjölda atóma þess í formúlunni.';
    if (!typed.endsWith('id')) return 'Seinna frumefnið fær endinguna -íð.';
    return nearly;
  }

  const metal = foldLetters(challenge.metal ?? '');
  const anion = foldLetters(challenge.nonmetal ?? challenge.polyatomicIon ?? '');
  const greek =
    startsWithGreek(typed) ||
    (anion !== '' && GREEK.some((prefix) => typed.endsWith(prefix + anion)));

  if (challenge.type === 'ionic-variable') {
    if (!roman)
      return 'Það vantar hleðslu málmsins: rómverska tölu í sviga strax á eftir nafni hans.';
    if (roman !== challenge.oxidationState)
      return 'Rómverska talan passar ekki við hleðslu málmsins. Leggðu saman hleðslur neikvæðu jónanna: hleðslur málmjónanna eiga að jafna þær út.';
  } else if (roman) {
    return ROMAN_NOT_HERE;
  }
  if (greek) return GREEK_NOT_HERE;
  if (metal && typed.startsWith(metal) && !typed.endsWith(anion)) {
    if (challenge.type === 'ionic-polyatomic')
      return 'Málmurinn er rétt nefndur. Líttu aftur á nafn fjölatóma jónarinnar.';
    // `-íð` on another element: the ending is right and the element is not.
    return typed.endsWith('id')
      ? 'Málmurinn er rétt nefndur og endingin -íð líka. Líttu aftur á hvaða málmleysingi er í formúlunni.'
      : 'Málmurinn er rétt nefndur. Líttu aftur á endingu málmleysingjans.';
  }
  if (anion && typed.endsWith(anion) && !typed.startsWith(metal))
    return 'Seinni hlutinn er réttur. Líttu aftur á nafn málmsins.';
  return nearly;
}
