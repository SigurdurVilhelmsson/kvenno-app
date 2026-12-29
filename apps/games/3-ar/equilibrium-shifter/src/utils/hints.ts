import type { Equilibrium, ShiftDirection, ShiftResult, Stress } from '../types';

const isHeat = (stress: Stress): boolean =>
  stress.type === 'increase-temp' || stress.type === 'decrease-temp';
const isPressure = (stress: Stress): boolean =>
  stress.type === 'increase-pressure' || stress.type === 'decrease-pressure';

/**
 * The third hint, which is also what a first wrong verdict says: how to decide, never which way
 * it shifts.
 *
 * Until 2026-11-14 it ended every stress with the answer, while only the fourth hint counted as
 * giving it away (decision item 1). Now only the last names a direction, and `hints.test.ts`
 * holds that for every stress the game offers. The pressure hint printed the two counts of gas
 * until 2026-12-26, which left nothing to do but compare them; now it says how to count.
 */
export function methodHint(eq: Equilibrium, stress: Stress): string {
  if (isHeat(stress)) {
    const change = stress.type === 'increase-temp' ? 'hituninni' : 'kælingunni';
    return eq.thermodynamics.type === 'exothermic'
      ? `Hvarfið er útvermið: framhvarfið gefur frá sér varma en bakhvarfið tekur til sín varma. Hvort þeirra vinnur á móti ${change}?`
      : `Hvarfið er innvermið: framhvarfið tekur til sín varma en bakhvarfið gefur frá sér varma. Hvort þeirra vinnur á móti ${change}?`;
  }
  if (isPressure(stress)) {
    return `Leggðu saman stuðlana framan við efnin sem eru merkt (g), fyrst vinstra megin og svo hægra megin. Efni án tölu hefur stuðulinn 1. Hvor hliðin hefur ${
      stress.type === 'increase-pressure' ? 'færri' : 'fleiri'
    } mól af gasi eða eru þau jafnmörg?`;
  }
  if (stress.type === 'add-catalyst') {
    return 'Hvati lækkar virkjunarorku framhvarfsins og bakhvarfsins jafnmikið. Breytir hann K eða aðeins því hve fljótt jafnvægi næst?';
  }
  const onTheLeft = stress.type === 'add-reactant' || stress.type === 'remove-reactant';
  const added = stress.type === 'add-reactant' || stress.type === 'add-product';
  return `${stress.target} er ${onTheLeft ? 'hvarfefni og stendur vinstra' : 'myndefni og stendur hægra'} megin í jöfnunni. Hvort hvarfið ${
    added ? 'eyðir því' : 'myndar meira af því'
  }, framhvarfið eða bakhvarfið?`;
}

/** A direction as the feedback and the last hint name it. */
export const DIRECTION_TEXT: Record<ShiftDirection, string> = {
  left: 'til vinstri ←',
  right: 'til hægri →',
  none: 'engin hliðrun ⇌',
};

/** The first hint: what to look at. */
function topic(stress: Stress): string {
  if (isHeat(stress)) {
    return 'Hér skiptir máli hvort hvarfið er innvermið eða útvermið. Skoðaðu formerkið á ΔH.';
  }
  if (isPressure(stress)) {
    return 'Hér skiptir máli hve mörg mól af gasi eru hvorum megin í jöfnunni.';
  }
  if (stress.type === 'add-catalyst') {
    return 'Hér skiptir máli hvaða áhrif hvati hefur á hraða framhvarfsins og bakhvarfsins.';
  }
  return 'Hér skiptir máli hvorum megin í jöfnunni efnið stendur.';
}

/** The second hint: the rule. */
function rule(stress: Stress): string {
  switch (stress.type) {
    case 'increase-temp':
      return 'Við hitun hliðrast kerfið í þá átt sem tekur til sín varma.';
    case 'decrease-temp':
      return 'Við kælingu hliðrast kerfið í þá átt sem gefur frá sér varma.';
    case 'increase-pressure':
      return 'Hærri þrýstingur hliðrar jafnvæginu til þeirrar hliðar sem hefur færri mól af gasi.';
    case 'decrease-pressure':
      return 'Lægri þrýstingur hliðrar jafnvæginu til þeirrar hliðar sem hefur fleiri mól af gasi.';
    case 'add-catalyst':
      return 'Hvati flýtir jafnmikið fyrir framhvarfinu og bakhvarfinu.';
    case 'add-reactant':
    case 'add-product':
      return 'Kerfið hliðrast frá þeirri hlið sem efni var bætt við.';
    case 'remove-reactant':
    case 'remove-product':
      return 'Kerfið hliðrast í átt að þeirri hlið sem efni var tekið af.';
  }
}

/**
 * The four hints of a question, in the order `Vísbending` opens them: what to look at, the rule,
 * the method and the answer. Only the last names a direction, so an answer checked with it open
 * is one the game had shown and is not counted (Siggi, 2026-10-23).
 */
export function hintTiers(eq: Equilibrium, stress: Stress, shift: ShiftResult): string[] {
  return [
    topic(stress),
    rule(stress),
    methodHint(eq, stress),
    `Rétt svar: ${DIRECTION_TEXT[shift.direction]}. ${shift.explanationIs}`,
  ];
}
