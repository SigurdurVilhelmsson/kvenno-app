import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toFigures,
} from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

import { molarSolubility, solubilityWithCommonIon } from '../engine/ksp';
import { saltBy } from './salts';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Every Ksp is Appendix D's
 * and each step is worked out from the numbers printed before it. Never take a task or a number
 * from a class test, which is confidential.
 */
const sci = (value: number, figures = 3) => ({
  value: Number(value.toExponential(figures - 1)),
  text: formatScientific(value, figures),
});
/** A step with three figures, or four where rounding the third again would miss the answer's two. */
const step = (value: number) => {
  const three = sci(value);
  const [whole] = three.text.split(' ');
  const [twice] = sci(value, 2).text.split(' ');
  const goesUp = whole.endsWith('5') && twice === whole.slice(0, -1);
  return goesUp ? sci(value, 4) : three;
};

// ------------------------------------------------- 1. from Ksp to grams per litre

const gramsTask = (
  id: string,
  p: { formula: 'CaF₂' | 'Ag₂CrO₄'; equation: string; expression: string; working: string }
): PaperTask => {
  const salt = saltBy(p.formula);
  const s = step(molarSolubility(salt));
  const mass = molarMass(p.formula);
  const grams = toFigures(s.value * mass.value, 2);
  const [one, two] = salt.x === 2 ? [salt.anion, salt.cation] : [salt.cation, salt.anion];
  return {
    id,
    heading: 'Frá Ksp að grömmum í lítra',
    task: [
      `${salt.name}, ${p.formula}, er torleyst salt. {Ksp = ${formatScientific(salt.ksp, 2)}} við 25 °C.`,
    ],
    parts: [
      'Skrifaðu jöfnu sem sýnir hvernig saltið leysist upp, og stæðuna fyrir Ksp.',
      'Reiknaðu mólarleysnina.',
      'Hver er leysnin í g/L?',
      'Hver er styrkur hvorrar jónar í mettaðri lausn?',
    ],
    solution: [
      `a) {${p.equation.replace(' ⇌ ', '} {⇌ ')}} og {${p.expression}}`,
      `b) Ef s mól leysast upp í hverjum lítra er {[${one}] = s} og {[${two}] = 2s}. {${p.working} = 4s³}.`,
      `{s = ∛(${formatScientific(salt.ksp, 2)} / 4)} {= ${s.text} M} {≈ ${sci(s.value, 2).text} M}`,
      `c) {${s.text} mól/L · ${mass.text} g/mól} {= ${grams.text} g/L}`,
      `d) {[${one}] = ${sci(s.value, 2).text} M} og {[${two}] = 2 · ${s.text}} {= ${sci(2 * s.value, 2).text} M}`,
    ],
    checks: [
      { id: 'hledslur', text: 'Jónirnar í jöfnunni hafa réttar hleðslur og stuðla.' },
      { id: 'fast', text: 'Fasta efnið er ekki í Ksp-stæðunni.' },
      { id: 'fjorir', text: 'Stuðullinn 2 er bæði inni í sviganum og settur í annað veldi: 4s³.' },
      { id: 'einingar', text: 'Ég skrifaði einingarnar þegar ég fór úr mól/L í g/L.' },
    ],
  };
};
const GRAMS: readonly PaperTask[] = [
  gramsTask('gromm-caf2', {
    formula: 'CaF₂',
    equation: 'CaF₂(s) ⇌ Ca²⁺(aq) + 2F⁻(aq)',
    expression: 'Ksp = [Ca²⁺][F⁻]²',
    working: 'Ksp = s · (2s)²',
  }),
  gramsTask('gromm-ag2cro4', {
    formula: 'Ag₂CrO₄',
    equation: 'Ag₂CrO₄(s) ⇌ 2Ag⁺(aq) + CrO₄²⁻(aq)',
    expression: 'Ksp = [Ag⁺]²[CrO₄²⁻]',
    working: 'Ksp = (2s)² · s',
  }),
];

// ------------------------------------------------------- 2. the common-ion effect

const commonTask = (
  id: string,
  p: { formula: 'AgBr' | 'BaSO₄' | 'CaCO₃'; source: string; ion: string; concentration: number }
): PaperTask => {
  const salt = saltBy(p.formula);
  const pure = step(molarSolubility(salt));
  const c = toFigures(p.concentration);
  const other = salt.cation;
  const less = step(solubilityWithCommonIon(salt, 'anion', p.concentration).approximate);
  const times = sci(pure.value / less.value, 2);
  return {
    id,
    heading: 'Hreint vatn eða saltlausn?',
    task: [
      `{Ksp = ${formatScientific(salt.ksp, 2)}} hjá ${p.formula}. Saltið er annars vegar sett í hreint vatn og hins vegar í {${c.text} M} lausn af ${p.source}.`,
    ],
    parts: [
      'Reiknaðu mólarleysnina í hreinu vatni.',
      `Reiknaðu mólarleysnina í lausninni af ${p.source}.`,
      'Hve mörgum sinnum minna leysist upp í lausninni?',
      'Útskýrðu með Q og K hvers vegna minna leysist upp. Breytist Ksp?',
    ],
    solution: [
      `a) {Ksp = s²}, svo {s = √(${formatScientific(salt.ksp, 2)})} {= ${pure.text} M} {≈ ${sci(pure.value, 2).text} M}`,
      `b) ${p.ion} er í lausninni fyrir: {[${p.ion}] = ${c.text} + s ≈ ${c.text} M}. Þá er {s = [${other}] = ${formatScientific(salt.ksp, 2)} / ${c.text}} {= ${less.text} M} {≈ ${sci(less.value, 2).text} M}.`,
      `c) {${pure.text} / ${less.text}} {= ${times.text}} sinnum minna.`,
      `d) Ksp breytist ekki, því hitinn er sá sami. Í lausninni er mikið af ${p.ion} fyrir, svo Q nær Ksp um leið og örlítið af ${other} er komið í lausnina. Þetta eru samjónahrif.`,
    ],
    checks: [
      {
        id: 'nalgun',
        text: 'Ég skrifaði hvers vegna sleppa má s við hliðina á styrk lausnarinnar.',
      },
      { id: 'hvor', text: 'Ég gáði hvaða jón saltið og lausnin eiga sameiginlega.' },
      { id: 'fast', text: 'Ég tók fram að Ksp er sama talan í báðum glösum.' },
      { id: 'q', text: 'Skýringin notar Q og Ksp.' },
    ],
  };
};
const COMMON: readonly PaperTask[] = [
  commonTask('samjon-agbr', { formula: 'AgBr', source: 'KBr', ion: 'Br⁻', concentration: 0.03 }),
  commonTask('samjon-baso4', {
    formula: 'BaSO₄',
    source: 'Na₂SO₄',
    ion: 'SO₄²⁻',
    concentration: 0.02,
  }),
  commonTask('samjon-caco3', {
    formula: 'CaCO₃',
    source: 'Na₂CO₃',
    ion: 'CO₃²⁻',
    concentration: 0.05,
  }),
];

// ------------------------------------------------------------- 3. Ksp compared

const COMPARE: PaperTask = (() => {
  const [chloride, chromate] = [saltBy('AgCl'), saltBy('Ag₂CrO₄')];
  const [s1, s2] = [sci(molarSolubility(chloride), 2), sci(molarSolubility(chromate), 2)];
  const text = (ksp: number) => formatScientific(ksp, 2);
  return {
    id: 'samanburdur',
    heading: 'Hvort leysist betur?',
    task: [
      `{Ksp(AgCl) = ${text(chloride.ksp)}} og {Ksp(Ag₂CrO₄) = ${text(chromate.ksp)}}. Nemandi segir: „AgCl er með hærra Ksp, svo það leysist betur.“`,
    ],
    parts: [
      'Reiknaðu mólarleysni beggja saltanna. Hafði nemandinn rétt fyrir sér?',
      'Hvers vegna dugar ekki að bera saman Ksp hér?',
      'Hvenær má bera saman leysni salta með því einu að bera saman Ksp?',
      'Teiknaðu mettaða lausn af Ag₂CrO₄ með fast efni á botninum. Hafðu jónirnar í réttum hlutföllum.',
    ],
    solution: [
      `a) AgCl: {s = √(${text(chloride.ksp)})} {= ${s1.text} M}. Ag₂CrO₄: {s = ∛(${text(chromate.ksp)} / 4)} {= ${s2.text} M}. Nei, meira leysist upp af Ag₂CrO₄.`,
      'b) Stæðurnar eru ólíkar. Hjá AgCl er Ksp = s² en hjá Ag₂CrO₄ er Ksp = 4s³. Tala í þriðja veldi verður miklu minni en í öðru veldi þegar s er langt undir 1.',
      'c) Þegar söltin gefa jafn margar jónir, til dæmis þegar bæði eru 1:1. Þá er stæðan eins og hærra Ksp þýðir hærri leysni.',
      'd) Fast efni er á botninum. Í lausninni eru lausar jónir, tvær Ag⁺ fyrir hverja CrO₄²⁻, og engar heilar Ag₂CrO₄-einingar.',
    ],
    checks: [
      { id: 'baedi', text: 'Ég reiknaði s fyrir bæði söltin áður en ég svaraði.' },
      { id: 'veldi', text: 'Ég skrifaði að veldisvísarnir í stæðunum eru ólíkir.' },
      { id: 'regla', text: 'Ég skrifaði hvenær má bera saman Ksp beint.' },
      { id: 'teikning', text: 'Á teikningunni eru tvöfalt fleiri Ag⁺ en CrO₄²⁻.' },
    ],
  };
})();

export const PAPER_TASKS: readonly PaperSlot[] = [GRAMS, COMMON, COMPARE];
