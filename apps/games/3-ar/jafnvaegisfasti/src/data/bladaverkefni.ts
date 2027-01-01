import {
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';

import { REACTIONS } from './reactions';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Each constant is the
 * book's own (`reactions.ts`); the mixtures are this game's, and every step is worked out from the
 * numbers printed before it. Never take a task or a number from a class test, which is
 * confidential.
 */
const constantOf = (id: string) => REACTIONS.find((reaction) => reaction.id === id)!.constant!;
const R_TEXT = '0,08206';

// ---------------------------------------------- 1. a measured mixture to Kc and Kp

/** H₂ + I₂ ⇌ 2HI has as much gas on both sides; 2NO₂ ⇌ N₂O₄ and 2SO₂ + O₂ ⇌ 2SO₃ have not. */
const nitrogenTask = (id: string, start: number, left: number): PaperTask => {
  const [c0, c] = [toFigures(start), toFigures(left)];
  const change = toFigures(c0.value - c.value);
  const made = toFigures(change.value / 2);
  const kc = toFigures(made.value / c.value ** 2);
  const t = toDecimals(constantOf('no2-n2o4').temperatureC! + 273.15, 0);
  const rt = toFigures(0.08206 * t.value);
  const kp = toFigures(kc.value / rt.value);
  return {
    id,
    heading: 'Frá mælingu að Kc og Kp',
    task: [
      '{2NO₂(g) ⇌ N₂O₄(g)}',
      `NO₂ er sett í tóma flösku við 25 °C og styrkurinn er {${c0.text} M} í upphafi. Þegar jafnvægi er náð mælist {[NO₂] = ${c.text} M}.`,
    ],
    parts: [
      'Skrifaðu stæðuna fyrir Kc.',
      'Settu upp ICE-töflu og finndu styrk N₂O₄ við jafnvægi.',
      'Reiknaðu Kc.',
      'Reiknaðu Kp.',
    ],
    solution: [
      'a) {Kc = [N₂O₄] / [NO₂]²}',
      `b) Af NO₂ hvarf {${c0.text} M − ${c.text} M} {= ${change.text} M}. Stuðlarnir eru 2 á móti 1, svo helmingi færri mól myndast af N₂O₄: {${change.text} M / 2} {= ${made.text} M}.`,
      `Í ICE-töflunni er NO₂ {${c0.text}}, {−${change.text}} og {${c.text}}, en N₂O₄ 0, {+${made.text}} og {${made.text}}.`,
      `c) {Kc = ${made.text} / (${c.text})²} {= ${kc.text}}`,
      `d) {Δn = 1 − 2 = −1}, svo {Kp = Kc · (RT)⁻¹}. {RT = ${R_TEXT} × ${t.text}} {= ${rt.text}} og {Kp = ${kc.text} / ${rt.text}} {= ${kp.text}}.`,
    ],
    checks: [
      { id: 'staeda', text: 'Myndefnið er í teljara og veldisvísirinn er stuðullinn úr jöfnunni.' },
      { id: 'hlutfall', text: 'Breytingin á N₂O₄ er helmingurinn af breytingunni á NO₂.' },
      { id: 'jafnvaegi', text: 'Ég setti styrkinn við jafnvægi inn í Kc, ekki upphafsstyrkinn.' },
      { id: 'dn', text: 'Ég taldi mól af gasi báðum megin til að finna Δn.' },
    ],
  };
};
const MEASURED: readonly PaperTask[] = [
  nitrogenTask('maeling-1', 0.1, 0.0162),
  nitrogenTask('maeling-2', 0.25, 0.0264),
];

// -------------------------------------------------------- 2. which way, and why

const directionTask = (
  id: string,
  p: {
    reaction: string;
    text: string;
    expression: string;
    gases: readonly [string, number][];
    q: (c: readonly number[]) => number;
    worked: (c: readonly string[]) => string;
  }
): PaperTask => {
  const { value, temperatureC } = constantOf(p.reaction);
  const amounts = p.gases.map(([formula, c]) => ({ formula, c: toFigures(c, 2) }));
  const q = toFigures(p.q(amounts.map(({ c }) => c.value)), 2);
  const k = toFigures(value, 2);
  const forward = q.value < value;
  return {
    id,
    heading: 'Í hvora átt fer hvarfið?',
    task: [
      `{${p.text}}`,
      `{Kc = ${k.text}} við ${temperatureC} °C. Í flöskunni eru ${amounts.map(({ formula, c }) => `{[${formula}] = ${c.text} M}`).join(', ')}.`,
    ],
    parts: [
      'Er kerfið í jafnvægi? Sýndu útreikning.',
      'Í hvora átt fer hvarfið þar til jafnvægi næst?',
      'Hvað gerist á meðan með styrk hvers efnis?',
    ],
    solution: [
      `a) {Q = ${p.expression}} {= ${p.worked(amounts.map(({ c }) => c.text))}} {= ${q.text}}. Kerfið er ekki í jafnvægi, því {Q ${forward ? '<' : '>'} K}.`,
      forward
        ? 'b) Q þarf að hækka. Til þess þarf meira af myndefnum og minna af hvarfefnum, svo hvarfið fer til hægri.'
        : 'b) Q þarf að lækka. Til þess þarf minna af myndefnum og meira af hvarfefnum, svo hvarfið fer til vinstri.',
      forward
        ? 'c) Styrkur hvarfefnanna lækkar og styrkur myndefnanna hækkar, í hlutföllum stuðlanna. Breytingarnar hætta þegar Q = K.'
        : 'c) Styrkur myndefnanna lækkar og styrkur hvarfefnanna hækkar, í hlutföllum stuðlanna. Breytingarnar hætta þegar Q = K.',
    ],
    checks: [
      { id: 'veldi', text: 'Veldisvísarnir í Q eru stuðlarnir úr jöfnunni.' },
      { id: 'samanburdur', text: 'Ég skrifaði samanburðinn á Q og K á blaðið.' },
      { id: 'rok', text: 'Ég rökstuddi áttina með því hvernig Q þarf að breytast.' },
    ],
  };
};
const DIRECTION: readonly PaperTask[] = [
  directionTask('att-hi', {
    reaction: 'vetnisjodid',
    text: 'H₂(g) + I₂(g) ⇌ 2HI(g)',
    expression: '[HI]² / ([H₂][I₂])',
    gases: [
      ['H₂', 0.04],
      ['I₂', 0.05],
      ['HI', 0.2],
    ],
    q: ([h, i, hi]) => hi ** 2 / (h * i),
    worked: ([h, i, hi]) => `(${hi})² / (${h} · ${i})`,
  }),
  directionTask('att-vatnsgas', {
    reaction: 'vatnsgas',
    text: 'CO(g) + H₂O(g) ⇌ CO₂(g) + H₂(g)',
    expression: '[CO₂][H₂] / ([CO][H₂O])',
    gases: [
      ['CO', 0.05],
      ['H₂O', 0.04],
      ['CO₂', 0.06],
      ['H₂', 0.03],
    ],
    q: ([co, w, c, h]) => (c * h) / (co * w),
    worked: ([co, w, c, h]) => `(${c} · ${h}) / (${co} · ${w})`,
  }),
];

// ------------------------------------------------------- 3. what K does not say

const WHY: PaperTask = {
  id: 'hvad-er-i-k',
  heading: 'Hvað er í stæðunni og hvað ekki?',
  task: [
    '{CaCO₃(s) ⇌ CaO(s) + CO₂(g)}',
    'Kalksteinn er hitaður í lokuðu íláti þar til jafnvægi er náð.',
  ],
  parts: [
    'Skrifaðu stæðuna fyrir Kp og útskýrðu hvers vegna föstu efnin eru ekki í henni.',
    'Meira af CaCO₃ er sett í ílátið við sama hita. Hvað verður um þrýsting CO₂? Útskýrðu.',
    'Hver er fastinn fyrir {CaO(s) + CO₂(g) ⇌ CaCO₃(s)}, skrifaður með Kp?',
  ],
  solution: [
    'a) {Kp = P(CO₂)}. Fast efni hefur alltaf sama „styrk“, það er jafn mörg mól í hverjum lítra af efninu sjálfu, hvort sem mikið eða lítið er af því. Það breytist ekki í hvarfinu og er því ekki í stæðunni.',
    'b) Þrýstingurinn breytist ekki. Kp er sá sami við sama hita og í stæðunni er aðeins P(CO₂). Það þarf bara að vera eitthvað eftir af báðum föstu efnunum.',
    'c) Jöfnunni er snúið við, svo teljari og nefnari skipta um sæti: {1 / Kp}.',
  ],
  checks: [
    { id: 'gas', text: 'Aðeins gasið er í stæðunni.' },
    {
      id: 'fast',
      text: 'Ég skrifaði hvers vegna fast efni er ekki í K, ekki aðeins að það sé regla.',
    },
    { id: 'hiti', text: 'Ég tók fram að K breytist ekki nema hitinn breytist.' },
    { id: 'umhverfa', text: 'Fastinn fyrir öfuga hvarfið er 1/K, ekki −K.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [MEASURED, DIRECTION, WHY];
