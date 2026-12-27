/**
 * Boiling points of the binary hydrides of groups 14 to 17, transcribed from the school's book,
 * and the five predictions Kanna asks about them. Nothing here is typed into a screen: the graph
 * and the texts read it.
 *
 * - `drawn` is where the book's graphs put the point (ch10/m68761): the worked example's graph
 *   of group 14, and the two graphs of groups 15 to 17 under the heading on hydrogen bonds. The
 *   book gives these as points on a graph and not as numbers, so each is a reading to about
 *   5 °C, and the screens draw them and do not print them.
 * - `stated` is a boiling point the book's text gives as a number, and only these are printed:
 *   ammonia (ch18/m68833), hydrogen fluoride (ch15/m68813) and water, whose vapour pressure
 *   reaches one atmosphere at 100 °C in appendix m68863.
 * - `TREND` is where the book's text says the lightest hydride of a group would boil if it
 *   followed the three heavier ones (m68761).
 * - The two liquids of the fourth prediction and their boiling points are that module's worked
 *   example, and the strength of a hydrogen bond beside a covalent bond is its text.
 */

export type Group = 14 | 15 | 16 | 17;
export type Period = 2 | 3 | 4 | 5;

export interface Hydride {
  formula: string;
  group: Group;
  period: Period;
  /** °C, read off the book's graph. */
  drawn: number;
  /** °C, where the book's text states the boiling point as a number. */
  stated?: number;
}

export const HYDRIDES: Hydride[] = [
  { formula: 'CH₄', group: 14, period: 2, drawn: -160 },
  { formula: 'SiH₄', group: 14, period: 3, drawn: -120 },
  { formula: 'GeH₄', group: 14, period: 4, drawn: -100 },
  { formula: 'SnH₄', group: 14, period: 5, drawn: -60 },
  { formula: 'NH₃', group: 15, period: 2, drawn: -40, stated: -33 },
  { formula: 'PH₃', group: 15, period: 3, drawn: -80 },
  { formula: 'AsH₃', group: 15, period: 4, drawn: -55 },
  { formula: 'SbH₃', group: 15, period: 5, drawn: -10 },
  { formula: 'H₂O', group: 16, period: 2, drawn: 100, stated: 100 },
  { formula: 'H₂S', group: 16, period: 3, drawn: -55 },
  { formula: 'H₂Se', group: 16, period: 4, drawn: -45 },
  { formula: 'H₂Te', group: 16, period: 5, drawn: -3 },
  { formula: 'HF', group: 17, period: 2, drawn: 25, stated: 19.5 },
  { formula: 'HCl', group: 17, period: 3, drawn: -80 },
  { formula: 'HBr', group: 17, period: 4, drawn: -60 },
  { formula: 'HI', group: 17, period: 5, drawn: -40 },
];

/** Where the lightest hydride would boil by its group's trend, °C (the book's text). */
export const TREND: Record<Exclude<Group, 14>, number> = { 15: -120, 16: -80, 17: -110 };

/** A hydrogen bond's strength as a share of a covalent bond's, per cent (the book's text). */
export const HYDROGEN_BOND_SHARE = { from: 5, to: 10 };

/** The worked example's two liquids of one formula, C₂H₆O, and one molar mass. */
export const ISOMERS = {
  etanol: { name: 'etanól', formula: 'CH₃CH₂OH', boils: 78.4 },
  eter: { name: 'dímetýleter', formula: 'CH₃OCH₃', boils: -24.8 },
  /** g/mól, the same for both. */
  molarMass: 46,
};

/** Molar masses of the group-14 hydrides as the worked example rounds them, g/mól. */
export const GROUP_14_MASSES = { 'CH₄': 16, 'SiH₄': 32, 'GeH₄': 77, 'SnH₄': 123 };

export const group = (g: Group): Hydride[] =>
  HYDRIDES.filter((h) => h.group === g).sort((a, b) => a.period - b.period);

export const hydride = (formula: string): Hydride => {
  const found = HYDRIDES.find((h) => h.formula === formula);
  if (!found) throw new Error(`no hydride ${formula}`);
  return found;
};

/** Where a hydride is drawn: at the stated value where the book states one. */
export const boils = (h: Hydride): number => h.stated ?? h.drawn;

/** Degrees between where a lightest hydride boils and where its group's trend puts it. */
export const aboveTrend = (g: Exclude<Group, 14>): number => boils(group(g)[0]) - TREND[g];

/** `−33`, `19,5`, `100`: a temperature as the screens print it, with a true minus sign. */
export const celsius = (value: number): string => {
  const whole = Number.isInteger(value);
  const digits = Math.abs(value)
    .toFixed(whole ? 0 : 1)
    .replace('.', ',');
  return `${value < 0 ? '−' : ''}${digits}`;
};

/** A difference rounded to the nearest ten, for „um 180 gráðum ofar“. */
export const tens = (degrees: number): number => Math.round(degrees / 10) * 10;

export interface KannaOption {
  id: string;
  label: string;
}

export interface KannaStep {
  id: 'flokkur-14' | 'vatn' | 'ammoniak-og-hf' | 'eter' | 'styrkur';
  /**
   * What the student is told before the question, sentence by sentence. A sentence the picture
   * says as well (`drawn`) is read out on a phone and not shown there, where the picture needs
   * the room.
   */
  setup: { text: string; drawn?: boolean }[];
  question: string;
  options: KannaOption[];
  /** The option that is what happens. */
  outcome: string;
  explanation: string;
}

/** The whole of what a step tells before its question, as one text. */
export const setupText = (step: KannaStep) => step.setup.map(({ text }) => text).join(' ');

const water = hydride('H₂O');
const ammonia = hydride('NH₃');
const fluoride = hydride('HF');
const { etanol, eter } = ISOMERS;

export const KANNA_STEPS: KannaStep[] = [
  {
    id: 'flokkur-14',
    setup: [
      { text: 'Efnasamband frumefnis og vetnis kallast hýdríð.' },
      { text: 'Hýdríð frumefnanna í flokki 14 eru CH₄, SiH₄, GeH₄ og SnH₄.', drawn: true },
      {
        text: 'Sameindirnar eru allar óskautaðar, svo að á milli þeirra verka aðeins London-kraftar.',
      },
      { text: 'Metan (CH₄) er léttast og SnH₄ þyngst.', drawn: true },
    ],
    question: 'Hvernig breytist suðumarkið niður flokkinn, frá CH₄ til SnH₄?',
    options: [
      { id: 'haekkar', label: 'Það hækkar með hverju efni' },
      { id: 'laekkar', label: 'Það lækkar með hverju efni' },
      { id: 'eins', label: 'Það er nánast það sama hjá öllum' },
      { id: 'metan', label: 'Metan sker sig úr og sýður við hæstan hita' },
    ],
    outcome: 'haekkar',
    explanation: `Því stærri sem sameindin er, því fleiri rafeindir hefur hún og því sterkari eru London-kraftarnir á milli sameindanna. Mólmassinn fer úr um ${GROUP_14_MASSES['CH₄']} g/mól í CH₄ í um ${GROUP_14_MASSES['SnH₄']} g/mól í SnH₄ og suðumarkið hækkar með honum. Þetta er stefnan sem búast má við þegar London-kraftar ráða.`,
  },
  {
    id: 'vatn',
    setup: [
      {
        text: `Hýdríð flokks 16 eru H₂O, H₂S, H₂Se og H₂Te. Grafið sýnir suðumark þriggja þeirra þyngstu. Strikalínan framlengir stefnuna upp flokkinn: eftir henni ætti léttasta efnið að sjóða við um ${celsius(TREND[16])} °C, þar sem spurningarmerkið er.`,
      },
    ],
    question: 'Sýður vatn (H₂O), léttasta efnið í flokknum, þar sem stefnan segir?',
    options: [
      { id: 'stenst', label: `Já, vatn sýður við um ${celsius(TREND[16])} °C` },
      { id: 'haerra', label: 'Nei, vatn sýður við miklu hærri hita' },
      { id: 'laegra', label: 'Nei, vatn sýður við enn lægri hita' },
    ],
    outcome: 'haerra',
    explanation: `Vatn sýður við ${celsius(boils(water))} °C, um ${tens(aboveTrend(16))} gráðum ofar en stefnan segir. Eftir stefnunni væri vatn gas við stofuhita. London-kraftar skýra ekki muninn, því að vatnssameindin er sú léttasta í flokknum. Eitthvað annað heldur vatnssameindunum saman.`,
  },
  {
    id: 'ammoniak-og-hf',
    setup: [
      {
        text: `Léttustu hýdríðin í flokkum 15 og 17 eru ammóníak (NH₃) og vetnisflúoríð (HF). Eftir strikalínunum ætti NH₃ að sjóða við um ${celsius(TREND[15])} °C og HF við um ${celsius(TREND[17])} °C.`,
      },
    ],
    question: 'Fylgja NH₃ og HF stefnu sinna flokka?',
    options: [
      { id: 'baedi-fylgja', label: 'Já, bæði fylgja stefnunni' },
      { id: 'nh3', label: 'NH₃ fylgir henni en HF ekki' },
      { id: 'hf', label: 'HF fylgir henni en NH₃ ekki' },
      { id: 'hvorugt', label: 'Hvorugt fylgir henni' },
    ],
    outcome: 'hvorugt',
    explanation: `NH₃ sýður við ${celsius(boils(ammonia))} °C og HF við ${celsius(boils(fluoride))} °C, um ${tens(aboveTrend(15))} og ${tens(aboveTrend(17))} gráðum ofar en stefnan segir. Metan (CH₄) fylgdi sinni stefnu. N, O og F eru þrjú rafneikvæðustu frumefnin. Vetnisatóm sem er bundið við eitt þeirra fær sterka jákvæða hlutahleðslu og dregst að N-, O- eða F-atómi í næstu sameind. Sá kraftur heitir vetnistengi.`,
  },
  {
    id: 'eter',
    setup: [
      {
        text: `Etanól (${etanol.formula}) og dímetýleter (${eter.formula}) hafa sömu sameindaformúlu, C₂H₆O, og sama mólmassa, ${ISOMERS.molarMass} g/mól.`,
      },
      {
        text: 'Í báðum sameindunum er súrefnisatóm. Í etanóli er eitt vetnisatóm bundið við súrefnið. Í dímetýleter eru öll vetnisatómin bundin við kolefni.',
        drawn: true,
      },
    ],
    question: 'Hvort efnið sýður við hærri hita?',
    options: [
      { id: 'etanol', label: 'Etanól, við miklu hærri hita' },
      { id: 'eter', label: 'Dímetýleter, við miklu hærri hita' },
      { id: 'eins', label: 'Þau sjóða við nánast sama hita' },
    ],
    outcome: 'etanol',
    explanation: `Etanól sýður við ${celsius(etanol.boils)} °C en dímetýleter við ${celsius(eter.boils)} °C, þótt mólmassinn sé sá sami. Það er ekki nóg að sameindin innihaldi O. Vetnisatóm verður að vera bundið við N, O eða F til að sameindirnar myndi vetnistengi sín á milli. Í dímetýleter er ekkert slíkt vetnisatóm.`,
  },
  {
    id: 'styrkur',
    setup: [
      {
        text: 'Í vatnssameind halda samgild tengi O og H saman. Á milli vatnssameinda verka vetnistengi, frá H í einni sameind að O í þeirri næstu.',
      },
    ],
    question: 'Hve sterkt er vetnistengi miðað við samgilt tengi?',
    options: [
      {
        id: 'veikara',
        label: `Miklu veikara, um ${HYDROGEN_BOND_SHARE.from} til ${HYDROGEN_BOND_SHARE.to} % af styrk þess`,
      },
      { id: 'alika', label: 'Álíka sterkt' },
      { id: 'sterkara', label: 'Miklu sterkara' },
    ],
    outcome: 'veikara',
    explanation: `Vetnistengi er millisameindakraftur en ekki efnatengi, þrátt fyrir nafnið. Styrkur þess er aðeins um ${HYDROGEN_BOND_SHARE.from} til ${HYDROGEN_BOND_SHARE.to} % af styrk samgilds tengis, en það er þó sterkara en aðrir tvískauts-tvískauts kraftar og London-kraftar milli lítilla sameinda. Þess vegna slitna vetnistengin þegar vatn sýður en sameindirnar sjálfar haldast heilar.`,
  },
];

export const KANNA_SUMMARY =
  'Suðumark segir til um krafta milli sameinda. Þar sem London-kraftar ráða hækkar það með stærð sameindanna. NH₃, H₂O og HF sjóða við miklu hærri hita en stefnan segir, því að sameindir þeirra mynda vetnistengi: H sem er bundið við N, O eða F dregst að N, O eða F í næstu sameind. Í Stigi 1 greinir þú hvaða kraftar verka í hverju efni.';

/** What each of Kanna's graphs shows, for a reader who cannot see it. No value is read off. */
export const GRAPH_SAID = {
  flokkur14:
    'Graf af suðumarki hýdríða 14. flokks eftir lotu. Suðumarkið hækkar með hverju efni, frá CH₄ í 2. lotu til SnH₄ í 5. lotu.',
  flokkur16Stefna: `Graf af suðumarki H₂S, H₂Se og H₂Te eftir lotu. Suðumarkið hækkar niður flokkinn. Strikalína framlengir stefnuna að spurningarmerki í 2. lotu, við um ${celsius(TREND[16])} °C.`,
  flokkur16: `Sama graf með vatni. H₂O er við ${celsius(boils(water))} °C, langt fyrir ofan spurningarmerkið.`,
  flokkar15og17Stefna:
    'Graf af suðumarki hýdríða 15. og 17. flokks í 3. til 5. lotu. Strikalínur framlengja stefnu hvors flokks að NH₃ og HF í 2. lotu, merktum með spurningarmerki.',
  flokkar15og17:
    'Sama graf með NH₃ og HF. Bæði efnin eru langt fyrir ofan staðinn sem stefna flokksins gefur.',
};

/** Captions of the two drawings of the fourth prediction and of the fifth. */
export const PAIR_CAPTIONS = {
  etanol: `Etanól sýður við ${celsius(etanol.boils)} °C. Punktalínan er vetnistengi.`,
  eter: `Dímetýleter sýður við ${celsius(eter.boils)} °C. Ekkert vetnistengi myndast.`,
  vatn: 'Heilu strikin eru samgild tengi innan sameindanna. Punktalínan er vetnistengi á milli þeirra.',
};
