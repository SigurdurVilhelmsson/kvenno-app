/**
 * Naming the error behind a wrong answer, for the `FeedbackPanel`'s
 * misconception slot.
 *
 * The Year-1 curriculum review found this game names no misconception at all —
 * zero call sites across all its items — so a wrong answer got "Rangt" and a
 * restatement of the right one. This looks at the number the student actually
 * gave and finds the single confusion that explains it, the way
 * `1-ar/molmassi`'s `diagnoseMistake` does; the review holds that up as one of
 * four patterns worth copying.
 *
 * Every function here returns `undefined` when the answer is not one it can
 * read. That is deliberate: a misconception the student does not hold is worse
 * than none, because they will try to act on it.
 *
 * None of them states the answer, or the numbers that give it in one step: a
 * wrong first try is followed by a second (`docs/game-ux-standard.md`), and the
 * worked answer is the explanation's, shown once the answer is out.
 * `first-try.test.ts` holds each first-try reason free of its question's answer.
 */

import type { Element } from '../data/elements';

export type ParticleQuestionType = 'protons' | 'electrons' | 'neutrons' | 'identify-by-particles';

const neutronCount = (el: Element): number => el.massNumber - el.atomicNumber;

/**
 * Level 3 — a particle count, or a table click for identify-by-particles.
 *
 * `given` is the number typed, or the sætistala of the element clicked.
 */
export function particleMisconception(
  type: ParticleQuestionType,
  element: Element,
  given: number
): string | undefined {
  const z = element.atomicNumber;
  const a = element.massNumber;
  const n = neutronCount(element);

  switch (type) {
    case 'protons':
    case 'electrons': {
      const particle = type === 'protons' ? 'Róteindir' : 'Rafeindir';
      if (given === a) {
        return `${particle} eru jafnmargar og sætistalan segir, ekki massatalan (${a}). Massatalan telur róteindir og nifteindir saman.`;
      }
      if (given === n && n !== z) {
        return 'Þú gafst upp fjölda nifteinda. Sætistalan telur róteindirnar, en nifteindirnar eru massatalan mínus sætistalan.';
      }
      if (given === Math.round(element.atomicMass) && given !== z) {
        return 'Talan neðst í reitnum í lotukerfinu er meðalatómmassi, meðaltal yfir samsætur, en ekki fjöldi einda. Sætistalan er efst í reitnum.';
      }
      return undefined;
    }

    case 'neutrons': {
      if (given === z) {
        return 'Þú gafst upp fjölda róteinda. Sætistalan telur róteindirnar, en nifteindirnar eru það sem eftir stendur af massatölunni þegar róteindirnar eru dregnar frá.';
      }
      if (given === a) {
        return `Massatalan (${a}) telur róteindir og nifteindir saman. Til að fá nifteindirnar einar þarf að draga sætistöluna frá.`;
      }
      if (given === a + z) {
        return 'Hér er lagt saman þar sem á að draga frá. Massatalan inniheldur róteindirnar nú þegar, svo sætistalan er dregin frá henni.';
      }
      if (given === Math.round(element.atomicMass) - z && given !== n) {
        return 'Þú notaðir meðalatómmassann úr lotukerfinu. Hann er meðaltal yfir samsætur og á ekki við um eina tiltekna samsætu. Notaðu massatöluna, sem stendur í heiti samsætunnar.';
      }
      return undefined;
    }

    case 'identify-by-particles': {
      if (given === n && n !== z) {
        return 'Þú valdir frumefnið eftir nifteindafjöldanum. Það er sætistalan, fjöldi róteinda, sem ræður hvaða frumefni þetta er. Nifteindirnar segja aðeins hvaða samsæta það er.';
      }
      if (given === a) {
        return 'Þú valdir eftir massatölunni. Sætistalan, fjöldi róteinda, ræður hvaða frumefni þetta er. Massatalan segir hvaða samsæta það er.';
      }
      return undefined;
    }
  }
}

/**
 * Level 1 — the student clicked the wrong cell while looking for an element.
 *
 * Lota and flokkur are the two coordinates of the table and students routinely
 * swap the words, so a click in the right row or the right column is worth
 * naming as exactly that.
 */
export function tableClickMisconception(target: Element, clicked: Element): string | undefined {
  if (clicked.symbol === target.symbol) return undefined;

  if (clicked.period === target.period) {
    return 'Þú valdir frumefni í réttri lotu en öðrum flokki. Lota er lárétt röð og flokkur er lóðréttur dálkur.';
  }
  if (clicked.group === target.group) {
    return 'Þú valdir frumefni í réttum flokki en annarri lotu. Flokkur er lóðréttur dálkur og lota er lárétt röð.';
  }
  if (Math.abs(clicked.atomicNumber - target.atomicNumber) === 1) {
    return 'Þú lentir á næsta frumefni í röðinni. Sætistölurnar hækka frá vinstri til hægri eftir lotunni og halda svo áfram lengst til vinstri í næstu lotu fyrir neðan.';
  }
  return undefined;
}

/**
 * Level 2 — the four question types, keyed on which option the student picked.
 *
 * Less signal than Level 3: the options are strings and the wrong ones are
 * mostly plausible-but-unrelated, so what is diagnosable here is the confusion
 * the question type invites rather than the specific choice. Each of these is
 * the one thing a student who gets that type wrong most often has wrong.
 */
export function level2Misconception(
  type: 'classify' | 'order-by-mass' | 'group-property' | 'trend'
): string | undefined {
  switch (type) {
    case 'classify':
      return 'Tegundin ræðst af sæti frumefnisins, ekki af nafninu. Hálfmálmar mynda þrep niður til hægri: B, Si, Ge og As. Málmar eru vinstra megin við þrepið og neðan við það, málmleysingjar hægra megin og ofan við það.';
    case 'order-by-mass':
      return 'Meðalatómmassi vex almennt með sætistölunni. Hún hækkar frá vinstri til hægri eftir lotunni og heldur svo áfram í næstu lotu fyrir neðan.';
    case 'group-property':
      return 'Það er flokkurinn, lóðrétti dálkurinn, sem gefur frumefnum svipaða eiginleika, því hann segir til um fjölda gildisrafeinda. Lotan, lárétta röðin, gerir það ekki.';
    case 'trend':
      return 'Lotubundnir eiginleikar eiga sér allir sömu skýringu: hversu fast kjarninn heldur í ystu rafeindirnar. Athugaðu fyrst hvort frumefnin tvö eru í sömu lotu eða sama flokki, því reglan er ekki sú sama fyrir hvort tveggja.';
  }
}

/**
 * Level 2 — the reason under a first wrong verdict: the rule to apply, and
 * nothing that says which option it picks. `level2Misconception` names the
 * metalloids, which would answer a classify question about one of them, so it
 * waits for the answer. A trend question has two options and one try, so it
 * never shows a first-try reason.
 */
export function level2FirstTry(
  type: 'classify' | 'order-by-mass' | 'group-property' | 'trend'
): string {
  switch (type) {
    case 'classify':
      return 'Tegundin ræðst af sæti frumefnisins, ekki af nafninu. Hálfmálmar mynda þrep niður til hægri. Málmar eru vinstra megin við þrepið og neðan við það, málmleysingjar hægra megin og ofan við það.';
    case 'order-by-mass':
      return 'Meðalatómmassi vex almennt með sætistölunni. Hún hækkar frá vinstri til hægri eftir lotunni og heldur svo áfram í næstu lotu fyrir neðan.';
    case 'group-property':
      return 'Það er flokkurinn, lóðrétti dálkurinn, sem gefur frumefnum svipaða eiginleika. Finndu táknin þrjú í lotukerfinu og sjáðu í hvaða dálki þau standa.';
    case 'trend':
      return 'Athugaðu fyrst hvort frumefnin tvö eru í sömu lotu eða sama flokki, því reglan er ekki sú sama fyrir hvort tveggja.';
  }
}

/**
 * Level 3 — the electrons in an ion. `charge` is the ion's, signed.
 */
export function ionMisconception(z: number, charge: number, given: number): string | undefined {
  if (given === z) {
    return `${z} er fjöldi rafeinda í hlutlausa atóminu. Jónin hefur hleðsluna ${Math.abs(charge)}${charge > 0 ? '+' : '−'}, svo rafeindirnar eru ${charge > 0 ? 'færri' : 'fleiri'} en róteindirnar.`;
  }
  if (given === z + charge) {
    return charge > 0
      ? 'Jákvæð hleðsla þýðir að atómið hefur misst rafeindir, ekki fengið þær: rafeindirnar eru færri en róteindirnar.'
      : 'Neikvæð hleðsla þýðir að atómið hefur fengið rafeindir, ekki misst þær: rafeindirnar eru fleiri en róteindirnar.';
  }
  if (given === Math.abs(charge)) {
    return 'Hleðslan segir hve mörgum rafeindum munar á jóninni og hlutlausa atóminu, ekki hve margar rafeindirnar eru. Byrjaðu á sætistölunni.';
  }
  return undefined;
}

/**
 * Level 3 — the average atomic mass from isotope abundances. Each check is the shortcut
 * that gives that number; within the level's tolerance of it, the shortcut is named.
 */
export function averageMassMisconception(
  isotopes: { massNumber: number; mass: number; percent: number }[],
  want: number,
  given: number,
  tolerance: number
): string | undefined {
  const near = (x: number) => Math.abs(given - x) <= tolerance;
  if (near(want)) return undefined;
  const plainMean = isotopes.reduce((s, i) => s + i.mass, 0) / isotopes.length;
  if (near(plainMean)) {
    return 'Þetta er venjulegt meðaltal massanna. Samsæturnar eru ekki jafn algengar, svo hver massi vegur eftir gnægð sinni: margfaldaðu hvern massa með hlutfalli sínu og leggðu saman.';
  }
  if (near(want * 100)) {
    return 'Prósenturnar þarf að gera að hlutfalli fyrst: 80,1 % er 0,801. Deildu summunni með 100.';
  }
  const commonest = isotopes.reduce((a, b) => (b.percent > a.percent ? b : a));
  if (near(commonest.massNumber) || near(commonest.mass)) {
    return 'Þetta er massi algengustu samsætunnar einnar. Hinar samsæturnar draga meðaltalið til sín, eftir því hve algengar þær eru.';
  }
  return undefined;
}
