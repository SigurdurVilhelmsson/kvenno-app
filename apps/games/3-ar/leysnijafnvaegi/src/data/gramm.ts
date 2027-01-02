import type { NumberItem, PracticeItem } from '@shared/components';
import { APPENDIX_D3_KSP } from '@shared/data/appendix-d';
import { formatDecimal, formatScientific, stepFigures } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';

import { type CompoundFormula, kspFromSolubility, molarSolubility } from '../engine/ksp';

/**
 * Leysni í g/L og Ksp úr pH (Siggi, 2027-01-01): the two ways the course's tests give or ask for a
 * solubility that no other section does. Ksp is Appendix D's, and every other number follows from
 * it. The solubility a question gives is rounded first, and the answer is worked out from that.
 */
export const GRAMM_TITLE = 'Leysni í g/L og Ksp úr pH';
export const GRAMM_CARD = 'Breyttu mólarleysni í grömm og finndu Ksp torleysts basa úr mældu pH.';

/** Ksp and a pH carry two figures, so an answer rounded to two must be right: up to 5 % off. */
const PERCENT = 5;
const NAMES = {
  'PbF₂': 'blý(II)flúoríðs',
  'CaF₂': 'kalsíumflúoríðs',
  'Ag₂CO₃': 'silfurkarbónats',
  'PbCl₂': 'blý(II)klóríðs',
  'CaCO₃': 'kalsíumkarbónats',
  'BaSO₄': 'baríumsúlfats',
  'CuCO₃': 'kopar(II)karbónats',
  'FeCO₃': 'járn(II)karbónats',
  'Mn(OH)₂': 'mangan(II)hýdroxíðs',
  'Fe(OH)₂': 'járn(II)hýdroxíðs',
} as const satisfies Partial<Record<CompoundFormula, string>>;
type Named = keyof typeof NAMES;

export const saltOf = (formula: Named) => {
  const { ksp, cation, anion } = APPENDIX_D3_KSP[formula];
  return { ksp, x: cation, y: anion };
};
const near = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 0.05;
const round = (value: number, figures = 3) => Number(value.toPrecision(figures));
const sci = (value: number, figures = 3) => formatScientific(value, figures);
/** Three figures, as a step keeps them: `7,80 × 10⁻³` under a hundredth, `4,50` above it. */
const show = (value: number, figures = 3) =>
  value < 0.01
    ? sci(value, figures)
    : formatDecimal(
        value,
        Math.max(0, figures - 1 - Math.floor(Math.log10(round(value, figures))))
      );
const mass = (formula: string) => tableMolarMass(formula);
const massLine = (formula: string) => `{M(${formula}) = ${formatDecimal(mass(formula), 2)} g/mól}`;

/** An answer has the figures of what it is worked from: two from a Ksp or a pH, three from a mass. */
const field = (label: string, unit: string | undefined, answer: number, digits = 2) => ({
  label,
  ...(unit ? { unit } : {}),
  answer,
  percent: PERCENT,
  scientific: true as const,
  digits,
});
const item = (made: Omit<NumberItem, 'kind' | 'tolerance'>): NumberItem => ({
  ...made,
  kind: 'number',
  tolerance: 0,
});

const toGrams = (id: string, formula: Named): NumberItem => {
  const s = round(molarSolubility(saltOf(formula)));
  const m = mass(formula);
  return item({
    id,
    prompt: `Mólarleysni ${NAMES[formula]}, ${formula}, er {${show(s)} M}. Hver er leysnin í g/L?`,
    given: massLine(formula),
    hint: 'Hvað þarf að gera við mól til að fá grömm?',
    fields: [field('Leysni', 'g/L', s * m, 3)],
    slip: ([typed]) =>
      near(typed, s / m)
        ? 'Hér er deilt með mólmassanum. Skrifaðu einingarnar: mól/L og g/mól. Hvort þarf þá að margfalda eða deila?'
        : 'Skrifaðu einingarnar upp. Þú byrjar á mól/L og átt að enda á g/L.',
    worked: `{${show(s)} mól/L · ${formatDecimal(m, 2)} g/mól} {= ${show(s * m)} g/L}.`,
  });
};

const toMolar = (id: string, formula: Named): NumberItem => {
  const m = mass(formula);
  const grams = round(molarSolubility(saltOf(formula)) * m);
  return item({
    id,
    prompt: `Í einum lítra af mettaðri lausn eru {${show(grams)} g} af ${formula}. Hver er mólarleysnin?`,
    given: massLine(formula),
    hint: 'Hve mörg mól eru í þessum massa?',
    fields: [field('Mólarleysni', 'M', grams / m, 3)],
    slip: ([typed]) =>
      near(typed, grams * m)
        ? 'Hér er margfaldað með mólmassanum. Skrifaðu einingarnar: g/L og g/mól. Hvort þarf þá að margfalda eða deila?'
        : 'Skrifaðu einingarnar upp. Þú byrjar á g/L og átt að enda á mól/L.',
    worked: `{${show(grams)} g/L / ${formatDecimal(m, 2)} g/mól} {= ${show(grams / m)} M}.`,
  });
};

const kspToGrams = (id: string, formula: Named): NumberItem => {
  const salt = saltOf(formula);
  const s = molarSolubility(salt);
  const m = mass(formula);
  const same = salt.x === 1 && salt.y === 1;
  const sText = show(
    s,
    stepFigures(s, (printed) => printed * m)
  );
  return item({
    id,
    prompt: `Hver er leysni ${NAMES[formula]}, ${formula}, í g/L?`,
    given: `{Ksp = ${sci(salt.ksp, 2)}}\n${massLine(formula)}`,
    hint: 'Skrifaðu upplausnarjöfnuna fyrst. Hve margar jónir af hvorri tegund koma úr hverri formúlueiningu?',
    fields: [field('Leysni', 'g/L', s * m)],
    slip: ([typed]) =>
      near(typed, s)
        ? 'Þetta er mólarleysnin, í mól/L. Hvað er eftir?'
        : !same && near(typed, Math.sqrt(salt.ksp) * m)
          ? 'Kvaðratrótin á aðeins við þegar hlutfall jónanna er 1:1. Hvert er hlutfallið hér?'
          : !same && near(typed, Math.cbrt(salt.ksp) * m)
            ? 'Þriðja rótin er rétt leið. En hvaða stuðull er á undan s³?'
            : 'Taktu tvö skref: fyrst mólarleysnina úr Ksp og svo grömm með mólmassanum.',
    worked: same
      ? `{Ksp = s²}, svo {s = √Ksp = ${sText} M}. {${sText} mól/L · ${formatDecimal(m, 2)} g/mól} {= ${show(s * m, 2)} g/L}.`
      : `{Ksp = 4s³}, svo {s = ∛(Ksp / 4) = ${sText} M}. {${sText} mól/L · ${formatDecimal(m, 2)} g/mól} {= ${show(s * m, 2)} g/L}.`,
  });
};

const gramsToKsp = (id: string, formula: Named): NumberItem => {
  const salt = saltOf(formula);
  const m = mass(formula);
  const grams = round(molarSolubility(salt) * m);
  const s = grams / m;
  const sText = show(
    s,
    stepFigures(s, (printed) => kspFromSolubility(printed, salt.x, salt.y))
  );
  return item({
    id,
    prompt: `Leysni ${NAMES[formula]}, ${formula}, mælist {${show(grams)} g/L}. Hvert er Ksp?`,
    given: massLine(formula),
    hint: 'Í Ksp-stæðunni er mólstyrkur. Hvað þarf þá að gera við g/L?',
    fields: [field('Ksp', undefined, kspFromSolubility(s, salt.x, salt.y))],
    slip: ([typed]) =>
      near(typed, kspFromSolubility(grams, salt.x, salt.y))
        ? 'Hér eru grömmin sett beint í stæðuna. Í hvaða einingu er styrkur í Ksp?'
        : near(typed, s)
          ? 'Þetta er mólarleysnin. Hvernig er Ksp skrifað með s?'
          : 'Breyttu g/L fyrst í mól/L. Skrifaðu svo Ksp-stæðuna með s.',
    worked: `{s = ${show(grams)} / ${formatDecimal(m, 2)}} {= ${sText} M}. {Ksp = s² = ${sci(kspFromSolubility(s, salt.x, salt.y), 2)}}.`,
  });
};

/** The pH of a saturated M(OH)₂ and what follows from it, to two decimals. */
export function saturated(formula: Named) {
  const s = molarSolubility(saltOf(formula));
  const ph = Number((14 + Math.log10(2 * s)).toFixed(2));
  const oh = round(10 ** (ph - 14));
  return { ph, oh, metal: oh / 2, ksp: (oh / 2) * oh ** 2 };
}

const metalItem = (id: string, formula: Named, ion: string): NumberItem => {
  const { ph, oh, metal } = saturated(formula);
  return item({
    id,
    prompt: `pH í mettaðri lausn ${NAMES[formula]}, ${formula}, mælist ${formatDecimal(ph, 2)}. Hver er styrkur ${ion}?`,
    hint: 'Finndu fyrst [OH⁻]. Skoðaðu svo hlutfall jónanna í formúlunni.',
    fields: [field(`[${ion}]`, 'M', metal)],
    slip: ([typed]) =>
      near(typed, oh)
        ? `Þetta er [OH⁻]. Hve margar OH⁻ koma á móti hverri ${ion}?`
        : near(typed, 2 * oh)
          ? 'Hlutfallið snýr öfugt. Af hvorri jóninni er meira í lausninni?'
          : near(typed, 10 ** -ph) || near(typed, 10 ** -ph / 2)
            ? 'Hér er notað [H⁺]. Hvaða jón kemur úr saltinu, og hvernig finnur þú styrk hennar úr pH?'
            : 'Farðu úr pH í pOH og þaðan í [OH⁻].',
    worked: `{pOH = 14,00 − ${formatDecimal(ph, 2)} = ${formatDecimal(14 - ph, 2)}}, svo {[OH⁻] = ${sci(oh)} M}. Ein ${ion} er á móti tveimur OH⁻: {[${ion}] = ${sci(metal, 2)} M}.`,
  });
};

const phToKsp = (id: string, formula: Named, ion: string): NumberItem => {
  const { ph, oh, metal, ksp } = saturated(formula);
  return item({
    id,
    prompt: `Notaðu sömu mælingu, pH ${formatDecimal(ph, 2)} í mettaðri lausn af ${formula}. Hvert er Ksp?`,
    hint: 'Hvaða veldisvísir er á [OH⁻] í Ksp-stæðunni?',
    fields: [{ ...field('Ksp', undefined, ksp), percent: 5 }],
    slip: ([typed]) =>
      near(typed, metal * oh)
        ? 'Skrifaðu stæðuna eftir upplausnarjöfnunni. Hvaða stuðull er á OH⁻?'
        : near(typed, oh ** 3)
          ? `Styrkur ${ion} er ekki sá sami og styrkur OH⁻. Hvert er hlutfallið?`
          : near(typed, metal * (2 * oh) ** 2)
            ? '[OH⁻] er þegar heildarstyrkurinn. Þarf að tvöfalda hann aftur?'
            : `Settu styrk beggja jónanna inn í {Ksp = [${ion}][OH⁻]²}.`,
    worked: `{Ksp = [${ion}][OH⁻]²} {= ${sci(metal)} · (${sci(oh)})²} {= ${sci(ksp, 2)}}.`,
  });
};

const ACID: PracticeItem = {
  id: 'gramm-syra',
  kind: 'choice',
  prompt:
    'Í glasi er mettuð lausn af Mn(OH)₂ og fast efni á botninum. Nokkrum dropum af sýru er bætt við. Hvað gerist?',
  hint: 'Hvað verður um OH⁻ þegar H⁺ kemur í lausnina?',
  options: [
    {
      id: 'meira',
      text: 'Meira af Mn(OH)₂ leysist upp',
      correct: true,
      why: 'H⁺ hvarfast við OH⁻. Þá er Q < Ksp og meira leysist upp þar til Q = Ksp á ný.',
    },
    {
      id: 'minna',
      text: 'Meira af Mn(OH)₂ fellur út',
      why: 'Það gerist ef styrkur annarrar jónarinnar hækkar. Hækkar [OH⁻] eða lækkar?',
    },
    {
      id: 'ekkert',
      text: 'Ekkert, því Ksp breytist ekki',
      why: 'Ksp breytist ekki, það er rétt. En breytist Q?',
    },
  ],
};
const BASE: PracticeItem = {
  id: 'gramm-basi',
  kind: 'choice',
  prompt:
    'Í glasi er mettuð lausn af Fe(OH)₂ og fast efni á botninum. Nokkrum dropum af NaOH-lausn er bætt við. Hvað gerist?',
  hint: 'Hvaða jón eiga efnin tvö sameiginlega?',
  options: [
    {
      id: 'minna',
      text: 'Meira af Fe(OH)₂ fellur út',
      correct: true,
      why: 'OH⁻ bætist við. Þá er Q > Ksp og fast efni fellur út þar til Q = Ksp á ný. Þetta eru samjónahrif.',
    },
    {
      id: 'meira',
      text: 'Meira af Fe(OH)₂ leysist upp',
      why: 'Það gerist ef styrkur annarrar jónarinnar lækkar. Hækkar [OH⁻] eða lækkar?',
    },
    {
      id: 'ekkert',
      text: 'Ekkert, því Ksp breytist ekki',
      why: 'Ksp breytist ekki, það er rétt. En breytist Q?',
    },
  ],
};

const both = (first: PracticeItem, second: PracticeItem): PracticeItem => ({
  ...first,
  versions: [second],
});

export const GRAMM_ITEMS: readonly PracticeItem[] = [
  both(toGrams('gramm-1', 'PbF₂'), toGrams('gramm-1b', 'CaF₂')),
  both(toMolar('gramm-2', 'Ag₂CO₃'), toMolar('gramm-2b', 'PbCl₂')),
  both(kspToGrams('gramm-3', 'CaCO₃'), kspToGrams('gramm-3b', 'BaSO₄')),
  both(kspToGrams('gramm-4', 'PbCl₂'), kspToGrams('gramm-4b', 'Ag₂CO₃')),
  both(gramsToKsp('gramm-5', 'CuCO₃'), gramsToKsp('gramm-5b', 'FeCO₃')),
  both(metalItem('gramm-6', 'Mn(OH)₂', 'Mn²⁺'), metalItem('gramm-6b', 'Fe(OH)₂', 'Fe²⁺')),
  both(phToKsp('gramm-7', 'Mn(OH)₂', 'Mn²⁺'), phToKsp('gramm-7b', 'Fe(OH)₂', 'Fe²⁺')),
  both(ACID, BASE),
];
