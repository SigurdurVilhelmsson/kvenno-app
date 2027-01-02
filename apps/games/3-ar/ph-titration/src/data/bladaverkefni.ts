import {
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { APPENDIX_D1_ACIDS, pKa } from '@shared/data/appendix-d';
import { formatScientific } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Every Ka comes from
 * Appendix D and each step is worked out from the numbers printed before it. Never take a task or
 * a number from a class test, which is confidential.
 */
const sci = (value: number, figures = 2) => ({
  value: Number(value.toExponential(figures - 1)),
  text: formatScientific(value, figures),
});

// ------------------------------------------- 1. three points on a titration curve

const curveTask = (
  id: string,
  p: {
    name: string;
    key: 'formic' | 'propionic' | 'benzoic';
    acid: string;
    base: string;
    ml: number;
    acidM: number;
    baseM: number;
  }
): PaperTask => {
  const { name, acid, base } = p;
  const ka = sci(APPENDIX_D1_ACIDS[p.key].ka[0]);
  const pk = toDecimals(pKa(ka.value), 2);
  const [ml, c, cb] = [toFigures(p.ml), toFigures(p.acidM), toFigures(p.baseM)];
  const mmol = toFigures(ml.value * c.value);
  const volume = toFigures(mmol.value / cb.value);
  const total = toFigures(ml.value + volume.value);
  const conjugate = toFigures(mmol.value / total.value);
  const kb = sci(1e-14 / ka.value);
  const oh = sci(Math.sqrt(kb.value * conjugate.value), 3);
  const poh = toDecimals(-Math.log10(oh.value), 2);
  const ph = toDecimals(14 - poh.value, 2);
  return {
    id,
    heading: 'Þrír staðir á títrunarferli',
    task: [
      `{${ml.text} mL} af {${c.text} M} ${name}, ${acid}, eru títraðir með {${cb.text} M} NaOH. {Ka = ${ka.text}}.`,
    ],
    parts: [
      'Hve marga mL af NaOH þarf í jafngildispunktinn?',
      'Hvert er pH þegar hálfnað er í jafngildispunktinn? Útskýrðu.',
      'Reiknaðu pH í jafngildispunktinum.',
      'Hvers vegna er pH þar ekki 7?',
    ],
    solution: [
      `a) {n(${acid}) = ${ml.text} mL × ${c.text} M} {= ${mmol.text} mmól}. Jafn mikið þarf af NaOH: {V = ${mmol.text} mmól / ${cb.text} M} {= ${volume.text} mL}.`,
      `b) Helmingur sýrunnar er orðinn ${base}, svo {[${acid}] = [${base}]}. Þá er log-liðurinn 0 og {pH = pKa = ${pk.text}}.`,
      `c) Allt er orðið ${base}. Rúmmálið er {${ml.text} + ${volume.text}} {= ${total.text} mL} og {[${base}] = ${mmol.text} mmól / ${total.text} mL} {= ${conjugate.text} M}.`,
      `{Kb = 1,0 × 10⁻¹⁴ / ${ka.text}} {= ${kb.text}} og {[OH⁻] = √(${kb.text} · ${conjugate.text})} {= ${oh.text} M}`,
      `{pOH = ${poh.text}} og {pH = 14,00 − ${poh.text}} {= ${ph.text}}`,
      `d) ${base} er samoka basi veikrar sýru. Hann tekur H⁺ af vatni og myndar OH⁻, svo lausnin er basísk.`,
    ],
    checks: [
      { id: 'mol', text: 'Ég fann mól sýrunnar áður en ég reiknaði rúmmálið.' },
      { id: 'half', text: 'Ég skrifaði hvers vegna pH = pKa þegar hálfnað er.' },
      { id: 'thynning', text: 'Í c) notaði ég rúmmál beggja lausna saman.' },
      { id: 'kb', text: 'Ég notaði Kb en ekki Ka í jafngildispunktinum.' },
    ],
  };
};
const CURVE: readonly PaperTask[] = [
  curveTask('ferill-maura', {
    name: 'maurasýru',
    key: 'formic',
    acid: 'HCOOH',
    base: 'HCOO⁻',
    ml: 20,
    acidM: 0.15,
    baseM: 0.12,
  }),
  curveTask('ferill-propion', {
    name: 'própansýru',
    key: 'propionic',
    acid: 'C₂H₅COOH',
    base: 'C₂H₅COO⁻',
    ml: 40,
    acidM: 0.12,
    baseM: 0.16,
  }),
];

// ---------------------------------------------------- 2. an unknown concentration

const unknownTask = (
  id: string,
  p: { sample: string; ml: number; start: number; end: number; baseM: number; dilution: number }
): PaperTask => {
  const ml = toFigures(p.ml);
  const [start, end] = [toDecimals(p.start, 2), toDecimals(p.end, 2)];
  const used = toDecimals(end.value - start.value, 2);
  const cb = toFigures(p.baseM);
  const mmol = toFigures(used.value * cb.value);
  const c = toFigures(mmol.value / ml.value);
  return {
    id,
    heading: 'Finndu styrk sýrunnar með títrun',
    task: [
      `${p.sample} er þynnt ${p.dilution}-falt með vatni. {${ml.text} mL} af þynntu lausninni eru settir í keiluflösku og títraðir með {${cb.text} M} NaOH. Mælipípettan sýnir {${start.text} mL} í upphafi og {${end.text} mL} þegar litvísirinn skiptir um lit. Sýran er einvirk.`,
    ],
    parts: [
      'Hver er mólstyrkur þynntu lausnarinnar?',
      'Hver var mólstyrkurinn áður en þynnt var?',
      'Nemandi bætti vatni í keiluflöskuna svo að meira væri í henni. Hefur það áhrif á svarið? Útskýrðu.',
      'Nemandi títraði aðeins of langt. Verður svarið of hátt eða of lágt?',
    ],
    solution: [
      `a) {V(NaOH) = ${end.text} mL − ${start.text} mL} {= ${used.text} mL}`,
      `{n(NaOH) = ${used.text} mL × ${cb.text} M} {= ${mmol.text} mmól}, og jafn mikið var af sýrunni. {C = ${mmol.text} mmól / ${ml.text} mL} {= ${c.text} M}.`,
      `b) {${c.text} M × ${p.dilution}} {= ${toFigures(c.value * p.dilution).text} M}`,
      'c) Nei. Mólin af sýru í flöskunni eru jafn mörg og því þarf jafn mikið af NaOH. Í a) er reiknað með rúmmáli sýrunnar sem var mælt, ekki vatninu.',
      'd) Of hátt. Þá mælist of mikið af NaOH og reiknast of mörg mól af sýru.',
    ],
    checks: [
      { id: 'munur', text: 'Rúmmálið er munurinn á aflestrunum.' },
      { id: 'hlutfall', text: 'Ég tók fram að eitt mól af NaOH hvarfast við eitt mól af sýru.' },
      { id: 'thynnt', text: 'Ég margfaldaði með þynningunni í lokin.' },
      { id: 'rok', text: 'Svörin í c) og d) eru rökstudd með mólum.' },
    ],
  };
};
const UNKNOWN: readonly PaperTask[] = [
  unknownTask('styrkur-1', {
    sample: 'Borðedik',
    ml: 10,
    start: 1.25,
    end: 18.05,
    baseM: 0.05,
    dilution: 10,
  }),
  unknownTask('styrkur-2', {
    sample: 'Saltsýra úr hreinsilegi',
    ml: 20,
    start: 0.4,
    end: 24.8,
    baseM: 0.1,
    dilution: 20,
  }),
];

// ------------------------------------------------------------- 3. two curves

const SKETCH: PaperTask = {
  id: 'tveir-ferlar',
  heading: 'Teiknaðu tvo ferla í sama hnitakerfi',
  task: [
    '{25,0 mL} af {0,10 M} HCl og {25,0 mL} af {0,10 M} CH₃COOH eru títraðir, hvor í sínu lagi, með {0,10 M} NaOH. pKa hjá ediksýru er 4,74.',
  ],
  parts: [
    'Teiknaðu báða ferlana í sama hnitakerfi, með mL af NaOH á lárétta ásnum og pH á þeim lóðrétta.',
    'Merktu inn jafngildispunktana, staðinn þar sem pH = pKa og stuðpúðasvæðið.',
    'Hvað er eins og hvað er ólíkt með ferlunum? Nefndu þrennt.',
    'Metýlrautt skiptir um lit við pH 4,4–6,2 og fenólþalín við pH 8,2–10. Hvor litvísirinn hentar fyrir ediksýruna? Hvers vegna?',
  ],
  solution: [
    'a) Ferill HCl byrjar í pH 1 og er næstum láréttur þar til hann fer beint upp við 25 mL. Ferill ediksýru byrjar í um pH 2,9, hækkar fyrst svolítið, er svo næstum flatur og fer upp við 25 mL. Eftir það fylgjast ferlarnir að.',
    'b) Báðir jafngildispunktarnir eru við 25 mL: hjá HCl í pH 7 og hjá ediksýru í um pH 8,7. pH = pKa = 4,74 við 12,5 mL. Stuðpúðasvæðið er flati hlutinn í kring, um það bil frá pH 3,7 til 5,7.',
    'c) Eins: jafn mikið þarf af NaOH og ferlarnir eru eins eftir jafngildispunktinn. Ólíkt: ediksýran byrjar í hærra pH, hefur stuðpúðasvæði og jafngildispunktur hennar er í hærra pH en 7. Stökkið er líka minna hjá henni.',
    'd) Fenólþalín. Jafngildispunkturinn er í um pH 8,7, sem er innan litskiptabilsins. Metýlrautt skiptir um lit löngu fyrr, á meðan enn er sýra eftir.',
  ],
  checks: [
    { id: 'sama', text: 'Báðir ferlarnir fara upp við 25 mL.' },
    { id: 'byrjun', text: 'Ediksýruferillinn byrjar í hærra pH en HCl-ferillinn.' },
    { id: 'pka', text: 'pH = pKa er merkt við hálft rúmmál jafngildispunktsins.' },
    { id: 'litvisir', text: 'Ég valdi litvísi eftir pH í jafngildispunktinum.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [CURVE, UNKNOWN, SKETCH];
