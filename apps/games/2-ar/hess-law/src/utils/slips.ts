/**
 * The slip behind a wrong number in part 3, where it can be told from the number itself.
 *
 * A first wrong try is told what went wrong and gets a second try, so nothing here prints
 * the answer: each text names the step that was missed (`docs/game-ux-standard.md`). A
 * number that matches no slip gets `formationMethod`, the way back into the calculation.
 */
import type { HeatTopic } from '../data/heat-problem';
import { toSubscripts } from './formula-display';
import { checkAnswer } from './hess-calculations';

interface Term {
  formula: string;
  coefficient: number;
  deltaHf: number;
}

export interface FormationItem {
  type: 'calculate' | 'reverse' | 'compare';
  reactants: Term[];
  products: Term[];
  correctAnswer: number;
  /** A `reverse` item asks for this compound's ΔH°f, given the reaction's ΔH°. */
  unknownCompound?: string;
  givenDeltaHrxn?: number;
}

const weighted = (terms: Term[]) => terms.reduce((sum, t) => sum + t.coefficient * t.deltaHf, 0);
const plain = (terms: Term[]) => terms.reduce((sum, t) => sum + t.deltaHf, 0);

/** `value` is `target`, as the level grades it, and `target` is not itself the answer. */
function hits(value: number, target: number, key: number): boolean {
  if (target === 0 || checkAnswer(target, key)) return false;
  return checkAnswer(value, target);
}

export function formationSlip(item: FormationItem, value: number): string | null {
  const key = item.correctAnswer;
  if (!Number.isFinite(value)) return null;

  if (item.type === 'reverse') {
    const unknown = [...item.reactants, ...item.products].find(
      (t) => t.formula === item.unknownCompound
    );
    const n = unknown?.coefficient ?? 1;
    if (n > 1 && hits(value, n * key, key)) {
      return `Þetta er ${n} × ΔH°f(${toSubscripts(item.unknownCompound ?? '')}). Deildu með stuðli efnisins í jöfnunni.`;
    }
    if (hits(value, -key, key)) {
      return 'Formerkið er öfugt. Leystu jöfnuna skref fyrir skref og gættu að mínusnum framan við summu hvarfefnanna.';
    }
    return null;
  }

  const products = weighted(item.products);
  const reactants = weighted(item.reactants);
  if (hits(value, -key, key)) {
    return 'Formerkið er öfugt. Summa hvarfefnanna er dregin frá summu myndefnanna, ekki öfugt.';
  }
  if (reactants !== 0 && hits(value, products + reactants, key)) {
    return 'Þú lagðir summurnar tvær saman. Summa hvarfefnanna er dregin frá summu myndefnanna.';
  }
  if (hits(value, plain(item.products) - plain(item.reactants), key)) {
    return 'Stuðlana vantar: hvert ΔH°f er margfaldað með stuðli efnisins í jöfnunni.';
  }
  if (reactants !== 0 && hits(value, products, key)) {
    return 'Þetta er summa myndefnanna. Summu hvarfefnanna á eftir að draga frá.';
  }
  return null;
}

/** A first wrong number with no slip to name: the way back into the calculation. */
export function formationMethod(item: FormationItem): string {
  return item.type === 'reverse'
    ? 'Settu þekktu gildin inn í ΔH° = Σ n·ΔH°f(myndefni) − Σ n·ΔH°f(hvarfefni) og einangraðu óþekkta gildið.'
    : 'Reiknaðu summu myndefnanna og summu hvarfefnanna hvora fyrir sig, hvert ΔH°f sinnum stuðul sinn og dragðu þá seinni frá þeirri fyrri.';
}

/**
 * Varmamælingar and Tengjaorka: a first wrong number that matches none of the problem's own
 * slips gets the relation its topic rests on, as the teaching page states it.
 */
export function heatMethod(topic: HeatTopic): string {
  if (topic === 'mcdt') {
    return 'Notaðu q = c × m × ΔT með ΔT = T(lok) − T(upphaf) og gættu að einingunum.';
  }
  if (topic === 'varmamaelir') {
    return 'Varminn sem eitt gefur frá sér tekur annað til sín: q(hvarf) = −q(lausn) og q = c × m × ΔT fyrir það sem hitnar eða kólnar.';
  }
  if (topic === 'massi') {
    return 'Farðu frá grömmum í mól með mólmassanum og notaðu svo hlutfallið í jöfnunni milli kJ og stuðuls efnisins.';
  }
  return 'Teldu tengin sem rofna og tengin sem myndast: ΔH ≈ Σ D(rofin tengi) − Σ D(mynduð tengi).';
}
