import {
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

import { WEAK_ACIDS } from './acids';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Every Ka is the game's own
 * and each step is worked out from the numbers printed before it. Never take a task or a number
 * from a class test, which is confidential.
 */
const acid = (id: string) => WEAK_ACIDS.find((one) => one.id === id)!;
const sci = (value: number, figures = 2) => ({
  value: Number(value.toExponential(figures - 1)),
  text: formatScientific(value, figures),
});

// ------------------------------------------------------- 1. pH of a weak acid

const phTask = (id: string, acidId: string, concentration: number): PaperTask => {
  const { nameDative, formula, conjugateBase, ka } = acid(acidId);
  const c = toFigures(concentration, 2);
  const k = sci(ka);
  const x = sci(Math.sqrt(k.value * c.value), 3);
  const share = toFigures((x.value / c.value) * 100, 2);
  const ph = toDecimals(-Math.log10(x.value), 2);
  return {
    id,
    heading: 'pH veikrar sýru, frá jöfnu að svari',
    task: [`Lausn af ${nameDative}, ${formula}, er {${c.text} M}. {Ka = ${k.text}}.`],
    parts: [
      'Skrifaðu jöfnuna fyrir klofnun sýrunnar og stæðuna fyrir Ka.',
      'Settu upp ICE-töflu og reiknaðu pH.',
      'Sýndu að nálgunin sem þú notaðir er í lagi.',
    ],
    solution: [
      `a) {${formula} ⇌ H⁺ + ${conjugateBase}} og {Ka = [H⁺][${conjugateBase}] / [${formula}]}`,
      `b) Í upphafi er sýran {${c.text} M} og jónirnar 0. Breytingin er −x hjá sýrunni og +x hjá jónunum. Við jafnvægi er {Ka = x² / (${c.text} − x)}.`,
      `Sýran er veik, svo {${c.text} − x ≈ ${c.text}}. Þá er {x = √(${k.text} · ${c.text})} {= ${x.text} M}.`,
      `{pH = −log(${x.text})} {= ${ph.text}}`,
      `c) {${x.text} / ${c.text} · 100 %} {= ${share.text} %}. Það er minna en 5 %, svo óhætt var að sleppa x í nefnaranum.`,
    ],
    checks: [
      { id: 'tafla', text: 'ICE-taflan er með þremur línum: upphaf, breyting og jafnvægi.' },
      { id: 'nalgun', text: 'Ég skrifaði hvar ég sleppti x og hvers vegna það má.' },
      { id: 'fimm', text: 'Ég reiknaði prósentuna og bar hana saman við 5 %.' },
      { id: 'stafir', text: 'pH er með tveimur aukastöfum.' },
    ],
  };
};
const PH: readonly PaperTask[] = [
  phTask('ph-edik', 'ediksyra', 0.35),
  phTask('ph-maura', 'maurasyra', 0.4),
  phTask('ph-hcn', 'vetnissyanid', 0.15),
];

// ------------------------------------------- 2. Ka and per cent from a measured pH

const kaTask = (id: string, name: string, concentration: number, measured: number): PaperTask => {
  const c = toFigures(concentration);
  const ph = toDecimals(measured, 2);
  const x = sci(10 ** -measured, 3);
  const left = toFigures(c.value - x.value);
  const ka = sci(x.value ** 2 / left.value);
  const kb = sci(1e-14 / ka.value);
  const share = toFigures((x.value / c.value) * 100, 2);
  return {
    id,
    heading: 'Frá mældu pH að Ka og Kb',
    task: [
      `Óþekkt einvirk sýra, ${name}, er leyst upp svo að styrkurinn er {${c.text} M}. pH mælist ${ph.text}.`,
    ],
    parts: [
      'Reiknaðu Ka.',
      'Hve mörg prósent af sýrunni hafa klofnað?',
      'Reiknaðu Kb fyrir samoka basann.',
      `Sama sýra er þynnt tífalt. Hvað verður um Ka og hvað verður um klofnunarhlutfallið?`,
    ],
    solution: [
      `a) {[H⁺] = 10⁻ᵖᴴ} {= ${x.text} M}. Jafn mikið er af samoka basanum. Eftir af sýrunni er {${c.text} − ${x.text}} {= ${left.text} M}.`,
      `{Ka = (${x.text})² / ${left.text}} {= ${ka.text}}`,
      `b) {${x.text} / ${c.text} · 100 %} {= ${share.text} %}`,
      `c) {Kb = Kw / Ka} {= 1,0 × 10⁻¹⁴ / ${ka.text}} {= ${kb.text}}`,
      'd) Ka breytist ekki, því það fer aðeins eftir sýrunni og hitanum. Klofnunarhlutfallið hækkar. Jónirnar hittast sjaldnar í þynnri lausn, svo minna af þeim sameinast aftur.',
    ],
    checks: [
      { id: 'h', text: 'Ég byrjaði á að breyta pH í [H⁺].' },
      { id: 'veldi', text: '[H⁺] er í öðru veldi, því samoka basinn er jafn mikill.' },
      { id: 'kw', text: 'Ég notaði Ka · Kb = Kw.' },
      { id: 'thynning', text: 'Í d) greindi ég á milli Ka og klofnunarhlutfalls.' },
    ],
  };
};
const KA: readonly PaperTask[] = [
  kaTask('ka-hx', 'HX', 0.12, 2.74),
  kaTask('ka-hy', 'HY', 0.25, 3.18),
];

// -------------------------------------------------- 3. strong against concentrated

const DRAW: PaperTask = {
  id: 'sterk-eda-thett',
  heading: 'Teiknaðu sterka og veika sýru',
  task: [
    'Í tveimur glösum eru jafn stórar lausnir, báðar {0,10 M}. Í öðru er saltsýra, HCl, og í hinu flússýra, HF.',
  ],
  parts: [
    'Teiknaðu tíu sýrueindir í hvoru glasi eins og þær eru eftir að sýran leystist upp. Slepptu vatninu.',
    'Í hvoru glasinu er pH lægra? Útskýrðu út frá teikningunni.',
    'Hvort efnið leiðir straum betur? Hvers vegna?',
    'Nemandi segir: „Flússýra er veik, svo hún er hættulaus.“ Hvað er rangt við það?',
  ],
  solution: [
    'a) Í glasinu með HCl eru tíu H⁺ og tíu Cl⁻, allar lausar hver frá annarri, og engin HCl. Í glasinu með HF eru níu eða tíu heilar HF-sameindir og í mesta lagi ein H⁺ og ein F⁻.',
    'b) Í saltsýrunni. Þar eru miklu fleiri H⁺ í sama rúmmáli, og því fleiri sem H⁺ eru, því lægra er pH.',
    'c) Saltsýran. Jónir bera strauminn og þar eru miklu fleiri jónir.',
    'd) Veik sýra klofnar lítið. Það segir ekkert um hve hættuleg hún er. Flússýra leysir upp gler og er eitruð í snertingu við húð.',
  ],
  checks: [
    { id: 'heil', text: 'Engin heil HCl-sameind er á teikningunni.' },
    { id: 'jafnt', text: 'Sýrueindirnar eru jafn margar í báðum glösum, tíu talsins.' },
    { id: 'por', text: 'Jafn margar plúsjónir og mínusjónir eru í hvoru glasi.' },
    { id: 'ord', text: 'Ég greindi á milli þess að sýra sé veik og að hún sé þunn.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [PH, KA, DRAW];
