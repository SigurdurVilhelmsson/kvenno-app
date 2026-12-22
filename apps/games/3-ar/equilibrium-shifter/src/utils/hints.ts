import type { Equilibrium, ShiftDirection, ShiftResult, Stress } from '../types';

/**
 * The third hint tier, «Aðferð»: how to decide, never which way it shifts.
 *
 * Until 2026-11-14 this tier ended every stress with the answer ("Hliðrun til
 * hægri (færri mól)", "Kerfið eyðir því → hliðrun til vinstri"), while only the
 * fourth tier counted as giving it away (decision item 1). Now only the solution
 * tier names a direction, and `hints.test.ts` holds that for every stress the
 * game offers.
 */
export function methodHint(eq: Equilibrium, stress: Stress): string {
  const reactantGas = eq.gasMoles?.reactants || 0;
  const productGas = eq.gasMoles?.products || 0;
  let method = '';
  const isExothermic = eq.thermodynamics.type === 'exothermic';
  if (stress.type === 'increase-temp' || stress.type === 'decrease-temp') {
    const change =
      stress.type === 'increase-temp'
        ? 'Hitun bætir varma við þá hlið.'
        : 'Kæling tekur varma af þeirri hlið.';
    method = isExothermic
      ? `Útvermið hvarf: skrifaðu varma sem myndefni, hægra megin í jöfnunni. ${change} Hvert hliðrast kerfið til að vega upp á móti?`
      : `Innvermið hvarf: skrifaðu varma sem hvarfefni, vinstra megin í jöfnunni. ${change} Hvert hliðrast kerfið til að vega upp á móti?`;
  } else if (stress.type === 'increase-pressure' || stress.type === 'decrease-pressure') {
    const fewerOrMore = stress.type === 'increase-pressure' ? 'færri' : 'fleiri';
    method = `Teldu mól gass hvorum megin: hvarfefni ${reactantGas}, myndefni ${productGas}. Hvor hliðin hefur ${fewerOrMore} mól gass, eða eru þær jafnar?`;
  } else if (stress.type === 'add-catalyst') {
    method =
      'Hvati lækkar virkjunarorku fram- og bakhvarfs jafn mikið. Breytir það K, eða aðeins því hve fljótt jafnvægi næst?';
  } else if (stress.type === 'add-reactant') {
    method = `Hvarfefninu ${stress.target} var bætt við. Það stendur vinstra megin í jöfnunni. Hvort hvarfið, fram eða bak, eyðir hluta af því?`;
  } else if (stress.type === 'remove-reactant') {
    method = `Hvarfefnið ${stress.target} var fjarlægt. Það stendur vinstra megin í jöfnunni. Hvort hvarfið, fram eða bak, myndar meira af því?`;
  } else if (stress.type === 'add-product') {
    method = `Myndefninu ${stress.target} var bætt við. Það stendur hægra megin í jöfnunni. Hvort hvarfið, fram eða bak, eyðir hluta af því?`;
  } else if (stress.type === 'remove-product') {
    method = `Myndefnið ${stress.target} var fjarlægt. Það stendur hægra megin í jöfnunni. Hvort hvarfið, fram eða bak, myndar meira af því?`;
  }
  return method;
}

/** A direction as the feedback and the last hint name it. */
export const DIRECTION_TEXT: Record<ShiftDirection, string> = {
  left: 'til vinstri ←',
  right: 'til hægri →',
  none: 'engin hliðrun ⇌',
};

/**
 * The four hints of a question, in the order `Vísbending` opens them: the
 * topic, the strategy, the method and the answer. Only the last names a
 * direction, so an answer checked with it open is one the game had shown and is
 * not counted (Siggi, 2026-10-23).
 */
export function hintTiers(eq: Equilibrium, stress: Stress, shift: ShiftResult): string[] {
  const isExothermic = eq.thermodynamics.type === 'exothermic';

  let topic: string;
  if (stress.type.includes('temp')) {
    topic = 'Þetta snýst um áhrif hitastigsbreytinga á jafnvægi og útvermin eða innvermin hvörf.';
  } else if (stress.type.includes('pressure')) {
    topic = 'Þetta snýst um áhrif þrýstingsbreytinga á gasjafnvægi og fjölda móla.';
  } else if (stress.type.includes('catalyst')) {
    topic = 'Þetta snýst um hlutverk hvata í efnahvörfum.';
  } else {
    topic = 'Þetta snýst um áhrif styrkbreytinga á jafnvægi.';
  }

  let strategy = 'Hugsaðu um hvernig kerfið reynir að minnka áhrif álagsins.';
  if (stress.type === 'increase-temp') {
    strategy = isExothermic
      ? 'Hvarf sem losar varma (útvermið) mun hliðrast í áttina sem „eyðir" viðbætta varmanum.'
      : 'Hvarf sem bindur varma (innvermið) mun hliðrast í áttina sem „nýtir" viðbætta varmann.';
  } else if (stress.type === 'decrease-temp') {
    // Cooling adds no heat, so the heating sentence above does not apply.
    strategy = isExothermic
      ? 'Hvarf sem losar varma (útvermið) mun hliðrast í áttina sem „myndar" varma í stað þess sem var tekinn burt.'
      : 'Hvarf sem bindur varma (innvermið) mun hliðrast í áttina sem „myndar" varma í stað þess sem var tekinn burt.';
  } else if (stress.type === 'increase-pressure') {
    strategy = 'Hærri þrýstingur mun hliðra jafnvæginu í áttina með FÆRRI mólum af gasi.';
  } else if (stress.type === 'decrease-pressure') {
    strategy = 'Lægri þrýstingur mun hliðra jafnvæginu í áttina með FLEIRI mólum af gasi.';
  } else if (stress.type === 'add-catalyst') {
    strategy = 'Hvatar flýta fyrir bæði fram- og bakhvarfi jafnt mikið.';
  } else if (stress.type.includes('add')) {
    strategy = 'Að bæta við efni veldur hliðrun BURT frá þeirri hlið.';
  } else if (stress.type.includes('remove')) {
    strategy = 'Að fjarlægja efni veldur hliðrun Í ÁTTINA að þeirri hlið.';
  }

  const solution = `Rétt svar: ${DIRECTION_TEXT[shift.direction]}. ${shift.explanationIs || ''}`;
  return [topic, strategy, methodHint(eq, stress), solution];
}
