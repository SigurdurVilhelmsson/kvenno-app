import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toFigures,
} from '@shared/components/PaperTasks';

import { type Fat, fatFormula, type FattyAcid, hydrogenFor, kindOf } from '../engine/fat';
import { LAURIC, LINOLEIC, OLEIC, PALMITIC, STEARIC } from './acids';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): a fat put together and
 * judged solid or liquid, the lye a batch of soap needs, and how soap takes fat off the hands.
 * The soap recipe here is arithmetic only and says so; the class's own lab has its worksheet.
 * Never take a task or a number from a class test, which is confidential.
 */

/** The three in the dative, after "úr". */
const dative = ({ name }: FattyAcid): string => name.replace(/a$/, 'u');
const three = ([a, b, c]: Fat): string => `${dative(a)}, ${dative(b)} og ${dative(c)}`;

// ------------------------------------------------- 1. a fat drawn

interface Drawn {
  fat: Fat;
  solid: boolean;
}
export const FATS: Readonly<Record<string, Drawn>> = {
  fita: { fat: [PALMITIC, OLEIC, STEARIC], solid: true },
  'fita-2': { fat: [OLEIC, LINOLEIC, OLEIC], solid: false },
  'fita-3': { fat: [LINOLEIC, PALMITIC, LINOLEIC], solid: false },
};
const NUMBERS = ['Engin', 'Ein', 'Tvær', 'Þrjár', 'Fjórar', 'Fimm'];

function fatTask(id: string): PaperTask {
  const { fat, solid } = FATS[id];
  const needs = hydrogenFor(fat);
  const bent = fat.filter((acid) => kindOf(acid) !== 'mettuð').length;
  return {
    id,
    heading: 'Settu saman fitu',
    task: [
      `Þríglýseríð er úr glýseróli, C₃H₈O₃, og þremur fitusýrum: ${three(fat)}.`,
      'Palmitínsýra er C₁₆H₃₂O₂ og sterínsýra C₁₈H₃₆O₂. Olíusýra er C₁₈H₃₄O₂ og línólsýra C₁₈H₃₂O₂.',
    ],
    parts: [
      'Teiknaðu þríglýseríðið og merktu estertengin.',
      'Hve margar vatnssameindir losna þegar það myndast? Hver er sameindaformúla þess?',
      'Er fitan líklega föst eða fljótandi við stofuhita? Rökstyddu svarið með lögun keðjanna.',
      'Hve margar H₂-sameindir þarf til að herða hverja fitusameind að fullu?',
    ],
    solution: [
      'a) Teikningin er hér fyrir ofan. Keðjurnar eru teiknaðar beinar til að spara pláss. Estertengin eru þrjú, á milli súrefnis úr glýseróli og kolefnisins í C=O á hverri fitusýru.',
      `b) Þrjár vatnssameindir, ein fyrir hvert estertengi. Ég legg saman atómin í glýseróli og fitusýrunum og dreg {3 H₂O} frá: {${fatFormula(fat)}}.`,
      solid
        ? `c) Líklega föst. Tvær keðjur eru mettaðar og beinar og aðeins ein er beygð um cis-tvítengi. Sameindirnar pakkast því nokkuð þétt. Kakósmjör er að miklu leyti úr svona fitu.`
        : `c) Líklega fljótandi. ${bent === 3 ? 'Allar keðjurnar eru ómettaðar' : 'Tvær keðjur af þremur eru ómettaðar'} og beygðar um cis-tvítengi. Þær pakkast illa, svo að kraftarnir á milli sameindanna eru veikir. Þannig eru jurtaolíur.`,
      `d) ${NUMBERS[needs]}, því að eitt H₂ fer á hvert C=C. Tvítengin í C=O teljast ekki með.`,
    ],
    checks: [
      {
        id: 'ester',
        text: 'Keðjurnar þrjár eru tengdar glýseróli um súrefni og estertengin merkt.',
      },
      { id: 'vatn', text: 'Þrjár vatnssameindir losna og formúlan er rétt.' },
      { id: 'logun', text: 'Ég nefni hvaða keðjur eru beinar og hverjar beygðar.' },
      { id: 'pakkast', text: 'Ég tengi lögunina við það hve þétt sameindirnar pakkast.' },
      { id: 'vetni', text: 'Ég tel aðeins tvítengi á milli kolefna.' },
    ],
  };
}

// ------------------------------------------------- 2. soap from a fat

interface Batch {
  /** The fat's name, and in the dative after "af" and "í". */
  name: string;
  dative: string;
  fat: Fat;
  soap: string;
  acid: string;
  grams: string;
}
const BATCHES: Readonly<Record<string, Batch>> = {
  sapa: {
    name: 'þrípalmitín',
    dative: 'þrípalmitíni',
    fat: [PALMITIC, PALMITIC, PALMITIC],
    soap: 'C₁₆H₃₁O₂Na',
    acid: 'palmitínsýru',
    grams: '50,0',
  },
  'sapa-2': {
    name: 'þríóleín',
    dative: 'þríóleíni',
    fat: [OLEIC, OLEIC, OLEIC],
    soap: 'C₁₈H₃₃O₂Na',
    acid: 'olíusýru',
    grams: '75,0',
  },
  'sapa-3': {
    name: 'þrílárín',
    dative: 'þríláríni',
    fat: [LAURIC, LAURIC, LAURIC],
    soap: 'C₁₂H₂₃O₂Na',
    acid: 'lárínsýru',
    grams: '40,0',
  },
};

function soapTask(id: string): PaperTask {
  const { name, dative, fat, soap, acid, grams } = BATCHES[id];
  const M = molarMass(fatFormula(fat));
  const naoh = molarMass('NaOH');
  const soapMass = molarMass(soap);
  const n = toFigures(Number(grams.replace(',', '.')) / M.value);
  const base = toFigures(3 * n.value);
  const lye = toFigures(base.value * naoh.value);
  const made = toFigures(base.value * soapMass.value);
  return {
    id,
    heading: 'Úr fitu í sápu',
    task: [
      `Þríglýseríðið ${name}, {${fatFormula(fat)}}, er úr glýseróli og þremur sameindum af ${acid}. Það hvarfast við NaOH og úr verður sápa, {${soap}}.`,
      `Þú hefur {${grams} g} af ${dative}. Mólmassi: fita {${M.text} g/mól}, NaOH {${naoh.text} g/mól} og sápa {${soapMass.text} g/mól}.`,
    ],
    parts: [
      'Skrifaðu hvarfið stillt. Hvað myndast annað en sápa?',
      'Reiknaðu massa NaOH sem þarf til að kljúfa alla fituna.',
      'Reiknaðu massa sápunnar sem getur mest myndast.',
      'Í sápugerð er oft haft aðeins minna af NaOH en reiknast. Hvers vegna?',
    ],
    solution: [
      `a) {${fatFormula(fat)} + 3 NaOH →} {C₃H₈O₃ + 3 ${soap}}. Glýseról, C₃H₈O₃, myndast líka.`,
      `b) Mól af fitu: {${grams} / ${M.text} = ${n.text} mól}`,
      `Þrjú estertengi eru í hverri fitusameind og hvert þarf eitt NaOH: {3 × ${n.text} = ${base.text} mól}`,
      `Massi NaOH: {${base.text} × ${naoh.text} = ${lye.text} g}`,
      `c) Jafnmörg mól myndast af sápu og fóru af NaOH: {${base.text} × ${soapMass.text} = ${made.text} g}`,
      'd) Þá klárast NaOH og svolítil fita verður eftir. Afgangur af NaOH í sápunni er ætandi og skaðar húðina.',
    ],
    checks: [
      { id: 'stillt', text: 'Hvarfið er stillt með 3 NaOH og 3 sápu og glýseról er nefnt.' },
      { id: 'mol', text: 'Mól af fitu eru reiknuð og svo margfölduð með 3.' },
      { id: 'massi', text: 'Massi NaOH og massi sápu eru með einingu.' },
      { id: 'afgangur', text: 'Ég nefni að afgangur af NaOH er ætandi.' },
    ],
  };
}

// ------------------------------------------------- 3. how soap washes

const WASH: PaperTask = {
  id: 'thvottur',
  heading: 'Hvernig nær sápa fitu af höndum?',
  task: [
    'Þú ert með feiti á höndunum. Vatn eitt og sér rennur af þeim, en með sápu næst feitin af.',
  ],
  parts: [
    'Teiknaðu eina sápujón. Merktu hausinn og halann og skrifaðu að hvorum þeirra vatn laðast.',
    'Teiknaðu fitudropa í vatni með sápu í kring. Sýndu hvernig sápan snýr.',
    'Útskýrðu í þremur eða fjórum setningum hvernig feitin fer burt með vatninu.',
    'Í hörðu vatni er mikið af Ca²⁺. Hvers vegna þarf þar meiri sápu?',
  ],
  solution: [
    'a) Halinn er löng keðja úr C og H og er óskautaður. Hausinn er COO⁻ með neikvæða hleðslu og vatn laðast að honum.',
    'b) Myndin er hér fyrir ofan. Halarnir eru inni í dropanum og hausarnir snúa út í vatnið.',
    'c) Halarnir eru óskautaðir eins og fitan og leysast upp í henni. Hausarnir eru hlaðnir og vatn laðast að þeim. Þannig umlykur sápan fituna í litlum dropum. Yfirborð dropanna er neikvætt hlaðið, svo að þeir hrinda hver öðrum frá sér, renna ekki saman og skolast burt með vatninu.',
    'd) Tvær fitusýrujónir bindast hverri Ca²⁺-jón og saltið fellur út. Það verður að grárri skán og þvær ekki, svo að minna er eftir af sápu.',
  ],
  checks: [
    { id: 'haus', text: 'Hausinn er merktur hlaðinn og halinn óskautaður.' },
    { id: 'dropi', text: 'Halarnir eru inni í fitunni og hausarnir úti í vatninu.' },
    { id: 'skyring', text: 'Ég útskýri bæði hvað halinn gerir og hvað hausinn gerir.' },
    { id: 'hart', text: 'Ég nefni að sápan fellur út með Ca²⁺.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  Object.keys(FATS).map(fatTask),
  Object.keys(BATCHES).map(soapTask),
  WASH,
];
