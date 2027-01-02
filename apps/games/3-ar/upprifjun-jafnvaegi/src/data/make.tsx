/**
 * Makes the review's items. An item is written as the quantities it gives; the answer, the slips
 * and the working are worked out here, so none can disagree with another. The items are the game's
 * own: the class's tests set the kinds of task, never a question. Every Ka, Kb and Ksp is Appendix
 * D's, every ΔfH° and S° the book's.
 */
import {
  anyTask,
  choiceTask,
  numberTask,
  threeFigures,
  twoFigures,
  Words,
  workedTarget,
  type AnyTask,
} from '@shared/components/Sections';
import { APPENDIX_D3_KSP, pKa } from '@shared/data/appendix-d';
import { formatDecimal, formatScientific, stepFigures } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

const R = 0.08206;
const three = (value: number) => threeFigures(value).text;
const two = (value: number) => formatDecimal(value, 2).replace('-', '−');
const plain = (value: number) => formatDecimal(value).replace('-', '−');
export const sci = (value: number) => formatScientific(value, 2);

/** What is printed between the question and its answers, line by line. */
const lines = (rows: readonly string[]) => (
  <div className="mt-2 space-y-1 text-center font-semibold text-warm-800" data-given>
    {rows.map((row) => (
      <p key={row}>
        <Words text={row} />
      </p>
    ))}
  </div>
);

interface Pick {
  id: string;
  prompt: string;
  hint: string;
  given?: readonly string[];
  /** The right answer, and why it is right. */
  right: readonly [text: string, why: string];
  /** Each wrong answer, and what to look at. Never the right one. */
  wrong: readonly (readonly [text: string, why: string])[];
}
export const pick = ({ id, prompt, hint, right, wrong, given }: Pick): AnyTask =>
  anyTask(
    choiceTask(
      {
        id,
        prompt,
        hint,
        options: [
          { id: 'right', text: right[0], why: right[1], correct: true },
          ...wrong.map(([text, why], index) => ({ id: `wrong-${index}`, text, why })),
        ],
      },
      given && lines(given)
    )
  );

const number = (p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  /** The answer is worked from a Ka, a Ksp or a pH, so it has two figures. */
  rough?: true;
  signed?: boolean;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
  given?: readonly string[];
}): AnyTask => {
  const { raw, rough, slips, general, given, ...item } = p;
  return anyTask(
    numberTask(
      {
        ...item,
        target: workedTarget({ raw, slips, general, ...(rough && { print: twoFigures }) }),
      },
      given && lines(given)
    )
  );
};

// ---------------------------------------------------------------------- gases

/** The volume of a weighed gas. */
export function gasVolume(
  id: string,
  p: { formula: string; grams: number; celsius: number; atm: number }
): AnyTask {
  const t = p.celsius + 273;
  const mass = tableMolarMass(p.formula);
  const n = p.grams / mass;
  const raw = (n * R * t) / p.atm;
  return number({
    id,
    prompt: `Hvert er rúmmál {${three(p.grams)} g} af ${p.formula} við ${p.celsius} °C og {${three(p.atm)} atm}?`,
    given: [`{M(${p.formula}) = ${formatDecimal(mass, 2)} g/mól}`, '{R = 0,08206 L·atm/(mól·K)}'],
    label: 'Rúmmál',
    unit: 'L',
    raw,
    hint: 'Hvaða stærð vantar í PV = nRT, og í hvaða einingu þarf hitinn að vera?',
    slips: [
      { value: (n * R * p.celsius) / p.atm, text: 'Hitinn er í °C. R er með kelvin.' },
      { value: (p.grams * R * t) / p.atm, text: 'Grömmin fóru beint í jöfnuna. Hvað þýðir n?' },
      { value: n * R * t * p.atm, text: 'Einangraðu V á ný. Hvort er margfaldað með P eða deilt?' },
    ],
    general: 'Finndu mólin, breyttu hitanum í kelvin og einangraðu V.',
    why: `{n = ${three(p.grams)} / ${formatDecimal(mass, 2)} = ${three(n)} mól} og {T = ${t} K}. {V = nRT / P = ${three(raw)} L}.`,
  });
}

/** A partial pressure from the total and the moles of two gases. */
export function partialPressure(
  id: string,
  p: { one: string; other: string; n: readonly [number, number]; atm: number }
): AnyTask {
  const all = p.n[0] + p.n[1];
  const raw = (p.n[0] / all) * p.atm;
  return number({
    id,
    prompt: `Í flösku eru {${three(p.n[0])} mól} af ${p.one} og {${three(p.n[1])} mól} af ${p.other}. Heildarþrýstingurinn er {${three(p.atm)} atm}. Hver er hlutþrýstingur ${p.one}?`,
    label: `P(${p.one})`,
    unit: 'atm',
    raw,
    hint: 'Hve stór hluti af öllum mólunum er þessi lofttegund?',
    slips: [
      {
        value: (p.n[0] / p.n[1]) * p.atm,
        text: `Hér er deilt með mólum ${p.other}. Hlutfallið er af öllum mólunum.`,
      },
      { value: p.atm - raw, text: `Þetta er hlutþrýstingur ${p.other}.` },
      {
        value: p.atm / 2,
        text: 'Mólin eru ekki jafn mörg, svo þrýstingurinn skiptist ekki til helminga.',
      },
    ],
    general: 'Mólhlutfall lofttegundar margfaldað með heildarþrýstingnum gefur hlutþrýstinginn.',
    why: `{X = ${three(p.n[0])} / ${three(all)} = ${three(p.n[0] / all)}} og {P = ${three(p.n[0] / all)} · ${three(p.atm)} = ${three(raw)} atm}.`,
  });
}

// ---------------------------------------------------------------- equilibrium

/** Kc of A ⇌ 2B from what was put in and what is left. */
export function iceConstant(
  id: string,
  p: { left: string; right: string; start: number; end: number }
): AnyTask {
  const change = p.start - p.end;
  const made = 2 * change;
  const raw = made ** 2 / p.end;
  return number({
    id,
    prompt: `Í upphafi er aðeins ${p.left} í flöskunni, {${three(p.start)} M}. Við jafnvægi er {[${p.left}] = ${three(p.end)} M}. Hvert er Kc?`,
    given: [`{${p.left}(g) ⇌ 2${p.right}(g)}`],
    label: 'Kc',
    unit: '',
    raw,
    hint: `Hve mikið hvarf af ${p.left}? Hve mikið myndaðist þá af ${p.right}?`,
    slips: [
      {
        value: change ** 2 / p.end,
        text: `Stuðullinn við ${p.right} er 2. Hve mikið myndast þá þegar ${p.left} hverfur?`,
      },
      { value: made / p.end, text: `Hvaða veldisvísir er á [${p.right}] í stæðunni?` },
      {
        value: made ** 2 / p.start,
        text: `Hér er upphafsstyrkurinn í stæðunni. Hvaða styrkur á að vera í Kc?`,
      },
    ],
    general: 'Settu upp ICE-töflu og settu styrkinn við jafnvægi inn í stæðuna fyrir Kc.',
    why: `{${three(p.start)} − ${three(p.end)} = ${three(change)} M} hvarf, svo {2 · ${three(change)} = ${three(made)} M} mynduðust. {Kc = (${three(made)})² / ${three(p.end)} = ${three(raw)}}.`,
  });
}

// ------------------------------------------------------------ acids and buffers

export function weakPh(
  id: string,
  p: { of: string; formula: string; ka: number; c: number }
): AnyTask {
  const x = Math.sqrt(p.ka * p.c);
  const raw = -Math.log10(x);
  return number({
    id,
    prompt: `Hvert er pH í {${three(p.c)} M} lausn af ${p.of}, ${p.formula}?`,
    given: [`{Ka = ${sci(p.ka)}}`],
    label: 'pH',
    unit: '',
    raw,
    hint: 'Sýran er veik. Finndu fyrst [H⁺] úr Ka.',
    slips: [
      { value: -Math.log10(p.c), text: 'Hér er reiknað eins og öll sýran klofni. Er hún sterk?' },
      { value: -Math.log10(p.ka * p.c), text: 'x² = Ka · C. Hvað vantar þá til að fá x?' },
      { value: -Math.log10(p.ka), text: 'Þetta er pKa. Styrkur sýrunnar skiptir líka máli.' },
    ],
    general: 'Notaðu {x = √(Ka · C)} og svo {pH = −log x}.',
    why: `{x = √(${sci(p.ka)} · ${three(p.c)})} {= ${formatScientific(x, 3)} M} og {pH = ${two(raw)}}.`,
  });
}

export function startConcentration(
  id: string,
  p: { of: string; formula: string; k: number; ph: number; base?: true }
): AnyTask {
  const x = 10 ** -(p.base ? 14 - p.ph : p.ph);
  const raw = (x * x) / p.k + x;
  const ion = p.base ? '[OH⁻]' : '[H⁺]';
  const name = p.base ? 'Kb' : 'Ka';
  return number({
    id,
    prompt: `pH í lausn af ${p.of}, ${p.formula}, er ${two(p.ph)}. Hver var styrkurinn í upphafi?`,
    given: [`{${name} = ${sci(p.k)}}`],
    label: 'Styrkur',
    unit: 'M',
    raw,
    rough: true,
    hint: p.base ? 'Basinn myndar OH⁻. Byrjaðu á pOH.' : 'Byrjaðu á að finna [H⁺] úr pH.',
    slips: [
      { value: x, text: `Þetta er ${ion}. Aðeins lítill hluti efnisins klofnaði.` },
      { value: x / p.k, text: `${ion} þarf að vera í öðru veldi.` },
      ...(p.base
        ? [
            {
              value: 10 ** (-2 * p.ph) / p.k,
              text: 'Hér er notað [H⁺]. Hvaða jón myndar basinn?',
            },
          ]
        : []),
    ],
    general: `Settu ${ion} inn í stæðuna fyrir ${name} og einangraðu styrkinn.`,
    why: `{${ion} = ${formatScientific(
      x,
      stepFigures(x, (printed) => (printed * printed) / p.k + printed)
    )} M}. {C = x² / ${name} + x = ${twoFigures(raw).text} M}.`,
  });
}

export function bufferPh(
  id: string,
  p: { acid: string; base: string; ka: number; na: number; nb: number; naoh?: number }
): AnyTask {
  const add = p.naoh ?? 0;
  const [a, b] = [p.na - add, p.nb + add];
  const pk = Number(pKa(p.ka).toFixed(2));
  const raw = pk + Math.log10(b / a);
  return number({
    id,
    prompt: `Í lausn eru {${three(p.na)} mól} af ${p.acid} og {${three(p.nb)} mól} af ${p.base}. ${
      add ? `{${three(add)} mól} af NaOH er bætt út í. ` : ''
    }Hvert er pH${add ? ' á eftir' : ''}?`,
    given: [`{pKa = ${two(pk)}}`],
    label: 'pH',
    unit: '',
    raw,
    hint: add
      ? 'Hvort hvarfast OH⁻ við sýruna eða basann? Reiknaðu það fyrst.'
      : 'Hvort er ofan við strikið í hlutfallinu, sýran eða basinn?',
    slips: [
      {
        value: pk + Math.log10(a / b),
        text: 'Hlutfallið snýr öfugt. Meira af basa á að hækka pH.',
      },
      ...(add
        ? [
            {
              value: pk + Math.log10(p.nb / p.na),
              text: 'Þetta er pH áður en NaOH kom í lausnina.',
            },
            {
              value: pk + Math.log10((p.nb - add) / (p.na + add)),
              text: 'OH⁻ er basi. Hvort eyðist þá, sýran eða samoka basinn?',
            },
          ]
        : []),
      { value: pk, text: 'Þetta er pKa. Það á við þegar jafn mikið er af sýru og basa.' },
    ],
    general: 'Notaðu Henderson-Hasselbalch-jöfnuna með mólum samoka basans ofan við strikið.',
    why: `${add ? `OH⁻ breytir sýru í basa: {${three(a)} mól} og {${three(b)} mól}. ` : ''}{pH = ${two(pk)} + log(${three(b)} / ${three(a)}) = ${two(raw)}}.`,
  });
}

/** What a titration says about the acid in the flask. */
export function titrated(id: string, p: { ml: number; base: number; m: number }): AnyTask {
  const raw = (p.base * p.m) / p.ml;
  return number({
    id,
    prompt: `{${three(p.ml)} mL} af einvirkri sýru eru títraðir með {${three(p.m)} M} NaOH. Í jafngildispunktinn þarf {${three(p.base)} mL}. Hver er mólstyrkur sýrunnar?`,
    label: 'Mólstyrkur',
    unit: 'M',
    raw,
    hint: 'Hve mörg mól af NaOH fóru í flöskuna?',
    slips: [
      {
        value: (p.ml * p.m) / p.base,
        text: 'Rúmmálin hafa víxlast. Mól NaOH eru M · V með rúmmálinu úr mælipípettunni.',
      },
      {
        value: (p.base * p.m) / (p.ml + p.base),
        text: 'Hér er deilt með öllu rúmmálinu. Í hvaða rúmmáli var sýran í upphafi?',
      },
    ],
    general: 'Mól sýru og basa eru jafn mörg í jafngildispunktinum.',
    why: `{${three(p.base)} mL · ${three(p.m)} M = ${three(p.base * p.m)} mmól}. {${three(p.base * p.m)} mmól / ${three(p.ml)} mL = ${three(raw)} M}.`,
  });
}

// ------------------------------------------------------------ solubility, ΔG°

export function gramsPerLitre(
  id: string,
  formula: keyof typeof APPENDIX_D3_KSP,
  of: string
): AnyTask {
  const { ksp, cation, anion } = APPENDIX_D3_KSP[formula];
  const same = cation === 1 && anion === 1;
  const s = same ? Math.sqrt(ksp) : Math.cbrt(ksp / 4);
  const mass = tableMolarMass(formula);
  return number({
    id,
    prompt: `Hver er leysni ${of}, ${formula}, í g/L?`,
    given: [`{Ksp = ${sci(ksp)}}`, `{M = ${formatDecimal(mass, 2)} g/mól}`],
    label: 'Leysni',
    unit: 'g/L',
    raw: s * mass,
    rough: true,
    hint: 'Skrifaðu Ksp-stæðuna með s. Hve margar jónir koma úr hverri formúlueiningu?',
    slips: [
      { value: s, text: 'Þetta er mólarleysnin. Hvað er eftir til að fá grömm?' },
      ...(same
        ? []
        : [
            {
              value: Math.sqrt(ksp) * mass,
              text: 'Kvaðratrótin á aðeins við þegar hlutfall jónanna er 1:1.',
            },
            { value: Math.cbrt(ksp) * mass, text: 'Hvaða stuðull er á undan s³ í stæðunni?' },
          ]),
    ],
    general: 'Finndu fyrst mólarleysnina úr Ksp og margfaldaðu svo með mólmassanum.',
    why: `{s = ${same ? '√Ksp' : '∛(Ksp / 4)'} = ${formatScientific(
      s,
      stepFigures(s, (printed) => printed * mass)
    )} M}. Margfaldað með mólmassanum fæst {${twoFigures(s * mass).text} g/L}.`,
  });
}

/** ΔG° at a temperature, from ΔH° in kJ and ΔS° in J/K. */
export function freeEnergy(id: string, p: { dh: number; ds: number; t: number }): AnyTask {
  const raw = p.dh - (p.t * p.ds) / 1000;
  return number({
    id,
    prompt: `Fyrir efnahvarf er {ΔH° = ${plain(p.dh)} kJ} og {ΔS° = ${plain(p.ds)} J/K}. Hvert er ΔG° við {${p.t} K}?`,
    label: 'ΔG°',
    unit: 'kJ',
    signed: true,
    raw,
    hint: 'ΔG° = ΔH° − TΔS°. Eru einingarnar eins í báðum liðum?',
    slips: [
      { value: p.dh - p.t * p.ds, text: 'ΔS° er í J en ΔH° í kJ. Hvað þarf að gera fyrst?' },
      { value: p.dh + (p.t * p.ds) / 1000, text: 'Gáðu að formerkinu á undan TΔS°.' },
      { value: -raw, text: 'Talan er rétt en formerkið ekki.' },
    ],
    general: 'Breyttu ΔS° í kJ/K og settu inn í ΔG° = ΔH° − TΔS°.',
    why: `{ΔG° = ${plain(p.dh)} − ${p.t} · ${p.ds < 0 ? `(${plain(p.ds / 1000)})` : plain(p.ds / 1000)}} {= ${three(raw)} kJ}. Hvarfið er ${raw < 0 ? '' : 'ekki '}sjálfgengt við þennan hita.`,
  });
}
