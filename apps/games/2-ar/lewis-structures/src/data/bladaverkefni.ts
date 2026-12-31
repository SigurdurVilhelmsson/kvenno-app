import { type PaperSlot, type PaperTask } from '@shared/components/PaperTasks';

import type { LewisDrawing } from '../utils/lewisLayout';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the second with two or
 * three versions, which come in turn as the student practises again. The substances are this
 * game's own.
 * Never take a task or a number from a class test, which is confidential.
 */

const CHLORINE = { symbol: 'Cl', bond: 'single', lonePairs: 3 } as const;
const HYDROGEN = { symbol: 'H', bond: 'single', lonePairs: 0 } as const;

export const PCL3: LewisDrawing = {
  central: { symbol: 'P', lonePairs: 1 },
  outer: [CHLORINE, CHLORINE, CHLORINE],
};
export const CH2O: LewisDrawing = {
  central: { symbol: 'C', lonePairs: 0 },
  outer: [HYDROGEN, HYDROGEN, { symbol: 'O', bond: 'double', lonePairs: 2 }],
};

export const TEIKNA: PaperTask = {
  id: 'teikna',
  heading: 'Teiknaðu Lewis-mynd',
  task: ['Teiknaðu Lewis-mynd af hvoru efni. Sýndu hvernig þú telur rafeindirnar.'],
  parts: ['PCl₃', 'CH₂O, þar sem C er í miðjunni'],
  solution: [
    'a) Gildisrafeindir: {5 + 3 × 7 = 26}. Þrjú eintengi nota 6 og þá eru 20 eftir. Hvert Cl fær 6 til að ná áttuhvolfi, alls 18. Síðustu 2 fara á P sem ótengt rafeindapar.',
    'b) Gildisrafeindir: {4 + 2 × 1 + 6 = 12}. Þrjú eintengi nota 6 og þá eru 6 eftir. Þær fara allar á O. Nú vantar C tvær rafeindir í áttuhvolf. Eitt ótengt par á O verður því að tengi, og þá er tvítengi á milli C og O.',
  ],
  checks: [
    { id: 'talning', text: 'Ég skrifaði hve margar gildisrafeindir eru í allt.' },
    { id: 'summa', text: 'Rafeindirnar á myndinni eru jafn margar og í talningunni.' },
    { id: 'attund', text: 'Öll atóm nema H hafa áttuhvolf og H hefur tvær rafeindir.' },
    { id: 'por', text: 'Öll ótengd rafeindapör sjást, líka á Cl og O.' },
  ],
};

/** The formal charges are gildisrafeindir − (ótengdar rafeindir + tengi). */
export const HOCL: LewisDrawing = {
  central: { symbol: 'O', lonePairs: 2, formalCharge: 0 },
  outer: [
    { ...HYDROGEN, formalCharge: 0 },
    { ...CHLORINE, formalCharge: 0 },
  ],
};
export const HCLO: LewisDrawing = {
  central: { symbol: 'Cl', lonePairs: 2, formalCharge: 1 },
  outer: [
    { ...HYDROGEN, formalCharge: 0 },
    { symbol: 'O', bond: 'single', lonePairs: 3, formalCharge: -1 },
  ],
};

export const FORMLEG_HLEDSLA: PaperTask = {
  id: 'formleg-hledsla',
  heading: 'Hvor röðin er betri?',
  task: ['Efni er úr einu H, einu O og einu Cl. Atómin gætu verið í röðinni H–O–Cl eða H–Cl–O.'],
  parts: [
    'Teiknaðu Lewis-mynd fyrir hvora röð.',
    'Reiknaðu formlega hleðslu allra atóma á báðum myndum.',
    'Hvor myndin er æskilegri? Rökstyddu.',
  ],
  solution: [
    'a) Gildisrafeindirnar eru {1 + 6 + 7 = 14} á báðum myndum. Tvö eintengi nota 4. Hinar 10 eru fimm ótengd rafeindapör, tvö á miðatóminu og þrjú á atóminu á endanum.',
    'b) Formleg hleðsla er gildisrafeindir atómsins mínus ótengdar rafeindir þess mínus fjöldi tengja.',
    'H–O–Cl: H er {1 − 0 − 1 = 0}, O er {6 − 4 − 2 = 0} og Cl er {7 − 6 − 1 = 0}.',
    'H–Cl–O: H er {1 − 0 − 1 = 0}, Cl er {7 − 4 − 2 = +1} og O er {6 − 6 − 1 = −1}.',
    'c) H–O–Cl er æskilegri. Þar er formleg hleðsla allra atóma 0. Á hinni myndinni eru +1 og −1.',
  ],
  checks: [
    { id: 'rafeindir', text: 'Báðar myndirnar hafa 14 rafeindir.' },
    { id: 'utreikningur', text: 'Útreikningur á formlegri hleðslu sést fyrir hvert atóm.' },
    { id: 'summa', text: 'Summa formlegu hleðslnanna er 0 á báðum myndum.' },
    { id: 'rok', text: 'Ég rökstuddi valið með formlegu hleðslunni.' },
  ],
};

export const HCN: LewisDrawing = {
  central: { symbol: 'C', lonePairs: 0 },
  outer: [
    { symbol: 'H', bond: 'single', lonePairs: 0 },
    { symbol: 'N', bond: 'triple', lonePairs: 1 },
  ],
};
export const HNC: LewisDrawing = {
  central: { symbol: 'N', lonePairs: 0, formalCharge: 1 },
  outer: [
    { symbol: 'H', bond: 'single', lonePairs: 0 },
    { symbol: 'C', bond: 'triple', lonePairs: 1, formalCharge: -1 },
  ],
};

export const FORMLEG_HLEDSLA_2: PaperTask = {
  id: 'formleg-hledsla-2',
  heading: FORMLEG_HLEDSLA.heading,
  task: ['Efni er úr einu H, einu C og einu N. Atómin gætu verið í röðinni H–C–N eða H–N–C.'],
  parts: FORMLEG_HLEDSLA.parts,
  solution: [
    'a) Gildisrafeindirnar eru {1 + 4 + 5 = 10} á báðum myndum. Tvö eintengi nota 4. Hinar 6 fara fyrst á atómið á endanum, en þá vantar miðatómið tvö pör upp á áttu. Þess vegna verða tvö þeirra að tengjum. Þá er þrítengi á milli C og N og eitt ótengt rafeindapar eftir á atóminu á endanum.',
    'b) Formleg hleðsla er gildisrafeindir atómsins mínus ótengdar rafeindir þess mínus fjöldi tengja.',
    'H–C–N: H er {1 − 0 − 1 = 0}, C er {4 − 0 − 4 = 0} og N er {5 − 2 − 3 = 0}.',
    'H–N–C: H er {1 − 0 − 1 = 0}, N er {5 − 0 − 4 = +1} og C er {4 − 2 − 3 = −1}.',
    'c) H–C–N er æskilegri. Þar er formleg hleðsla allra atóma 0. Á hinni myndinni eru +1 og −1.',
  ],
  checks: [
    { id: 'rafeindir', text: 'Báðar myndirnar hafa 10 rafeindir.' },
    { id: 'atta', text: 'C og N hafa áttuhvolf á báðum myndum, með þrítengi á milli sín.' },
    ...FORMLEG_HLEDSLA.checks.slice(1),
  ],
};

export const GRINDARORKA: PaperTask = {
  id: 'grindarorka',
  heading: 'Grindarorka með eigin orðum',
  task: ['Berðu saman söltin KCl, NaF og SrO.'],
  parts: [
    'Útskýrðu hvað grindarorka er og skrifaðu jöfnuna sem á við NaF.',
    'Raðaðu söltunum eftir vaxandi grindarorku.',
    'Rökstyddu röðina.',
  ],
  solution: [
    'a) Grindarorka er orkan sem þarf til að sundra einu móli af föstu jónaefni í jónir í gasham. {NaF(s) →} {Na⁺(g) + F⁻(g)}, {ΔH > 0}.',
    'b) {KCl < NaF < SrO}',
    'c) Hleðslan skiptir mestu. Í SrO eru jónirnar Sr²⁺ og O²⁻ en í hinum söltunum +1 og −1. Aðdráttarkrafturinn er því mestur í SrO og grindarorkan langhæst.',
    'KCl og NaF hafa sömu hleðslur, svo þar ræður stærðin. Na⁺ er minni en K⁺ og F⁻ er minni en Cl⁻. Jónirnar í NaF eru nær hvor annarri og því er grindarorkan hærri.',
  ],
  checks: [
    { id: 'gas', text: 'Jónirnar í jöfnunni eru í gasham og saltið er fast efni.' },
    { id: 'hledsla', text: 'Ég skrifaði hleðslur jónanna í hverju salti og bar þær fyrst saman.' },
    { id: 'staerd', text: 'Ég bar saman stærð jónanna í KCl og NaF.' },
    { id: 'kraftur', text: 'Ég tengdi hleðslu og fjarlægð við aðdráttarkraftinn á milli jónanna.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  TEIKNA,
  [FORMLEG_HLEDSLA, FORMLEG_HLEDSLA_2],
  GRINDARORKA,
];
