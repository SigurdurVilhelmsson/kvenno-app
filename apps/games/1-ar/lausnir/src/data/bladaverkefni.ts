import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// -------------------------------------------------------- 1. make a solution

const solutionTask = (given: {
  id: string;
  formula: string;
  /** The salt after `af`. */
  of: string;
  flask: number;
  molarity: number;
}): PaperTask => {
  const { formula, flask } = given;
  const mass = molarMass(formula);
  const molarity = toFigures(given.molarity);
  const litres = toFigures(flask / 1000).text;
  const moles = toFigures(molarity.value * (flask / 1000));
  return {
    id: given.id,
    heading: 'Útbúðu lausn úr föstu efni',
    task: [
      `Þú átt að útbúa ${flask} mL af ${molarity.text} M lausn af ${given.of}, ${formula}. Þú hefur fast efnið, vog, bikarglas og ${flask} mL mæliflösku.`,
    ],
    parts: [
      `Hve mörg grömm af ${formula} þarftu?`,
      'Lýstu skref fyrir skref hvernig þú útbýrð lausnina.',
    ],
    solution: [
      `a) {n = ${molarity.text} mól/L × ${litres} L} {= ${moles.text} mól}`,
      `{m = ${moles.text} mól × ${mass.text} g/mól} {= ${toFigures(moles.value * mass.value).text} g}`,
      `b) Vigtaðu efnið. Leystu það upp í bikarglasi í minna vatni en ${flask} mL. Helltu lausninni í mæliflöskuna.`,
      'Skolaðu bikarglasið með vatni og helltu skolvatninu líka í flöskuna. Fylltu með vatni að strikinu. Lokaðu flöskunni og blandaðu vel.',
    ],
    checks: [
      { id: 'litrar', text: `Ég breytti ${flask} mL í ${litres} L.` },
      { id: 'einingar', text: 'Einingar eru við allar tölur í útreikningnum.' },
      { id: 'uppleyst', text: 'Efnið er leyst upp áður en flaskan er fyllt.' },
      {
        id: 'strik',
        text: `Ég fyllti að strikinu. Ég bætti ekki ${flask} mL af vatni við saltið.`,
      },
      { id: 'skola', text: 'Ég skolaði bikarglasið í flöskuna, svo ekkert salt tapist.' },
    ],
  };
};

const UTBUA: readonly PaperTask[] = [
  solutionTask({
    id: 'utbua',
    formula: 'KNO₃',
    of: 'kalíumnítrati',
    flask: 250,
    molarity: 0.15,
  }),
  solutionTask({
    id: 'utbua-2',
    formula: 'Na₂CO₃',
    of: 'natríumkarbónati',
    flask: 100,
    molarity: 0.25,
  }),
  solutionTask({
    id: 'utbua-3',
    formula: 'K₂SO₄',
    of: 'kalíumsúlfati',
    flask: 500,
    molarity: 0.08,
  }),
];

// ------------------------------------------------------------------ 2. dilute

const diluteTask = (given: {
  id: string;
  formula: string;
  stock: number;
  wanted: number;
  total: number;
}): PaperTask => {
  const { formula, total } = given;
  const stock = toFigures(given.stock);
  const wanted = toFigures(given.wanted);
  const take = toFigures((wanted.value * total) / stock.value);
  return {
    id: given.id,
    heading: 'Þynntu stofnlausn',
    task: [
      `Þú átt ${stock.text} M stofnlausn af ${formula} og þarft ${toFigures(total).text} mL af ${wanted.text} M lausn.`,
    ],
    parts: [
      'Hve marga mL af stofnlausninni þarftu?',
      `Hvers vegna eru mólin af ${formula} jafn mörg fyrir og eftir þynninguna, þótt mólstyrkurinn lækki?`,
    ],
    solution: [
      'a) {M₁V₁ = M₂V₂}',
      `{V₁ = ${wanted.text} M × ${toFigures(total).text} mL / ${stock.text} M} {= ${take.text} mL}`,
      'b) Aðeins vatni er bætt við. Allt saltið sem var í stofnlausninni er enn í flöskunni, svo mólin eru jafn mörg. Þau eru nú í stærra rúmmáli og þess vegna eru færri mól í hverjum lítra.',
    ],
    checks: [
      { id: 'jafna', text: 'Jafnan er á blaðinu áður en tölurnar eru settar inn.' },
      {
        id: 'hvad',
        text: 'Ég merkti hvor talan á við stofnlausnina og hvor við þynntu lausnina.',
      },
      { id: 'staerd', text: `Ég gáði hvort V₁ væri minna en ${total} mL.` },
      { id: 'vatn', text: 'Ég skrifaði að aðeins vatni er bætt við.' },
      { id: 'rummal', text: 'Ég skrifaði að sömu mól eru í stærra rúmmáli.' },
    ],
  };
};

const THYNNING: readonly PaperTask[] = [
  diluteTask({ id: 'thynning', formula: 'NaCl', stock: 2.5, wanted: 0.4, total: 100 }),
  diluteTask({ id: 'thynning-2', formula: 'KBr', stock: 1.5, wanted: 0.12, total: 200 }),
  diluteTask({ id: 'thynning-3', formula: 'CaCl₂', stock: 3, wanted: 0.45, total: 50 }),
];

// ------------------------------------------------------- 3. ions in a solution

interface Ion {
  formula: string;
  count: number;
}

const ionTask = (given: {
  id: string;
  formula: string;
  of: string;
  grams: number;
  volume: number;
  cation: Ion;
  /** A polyatomic ion, and the elements it is not split into. */
  anion: Ion;
  elements: string;
  factorCheck: string;
}): PaperTask => {
  const { formula, cation, anion, volume } = given;
  const mass = molarMass(formula);
  const grams = toDecimals(given.grams, 2);
  const litres = toFigures(volume / 1000);
  const moles = toFigures(grams.value / mass.value);
  const molarity = toFigures(moles.value / litres.value);
  const counted = ({ formula: ion, count }: Ion) => `${count === 1 ? '' : count}${ion}`;
  const ionLine = ({ formula: ion, count }: Ion) =>
    `{${ion}: ${count} × ${molarity.text} M = ${toFigures(count * molarity.value).text} M}`;
  return {
    id: given.id,
    heading: 'Styrkur jóna í lausn',
    task: [
      `${grams.text} g af ${given.of}, ${formula}, eru leyst upp í vatni og fyllt að ${volume} mL.`,
    ],
    parts: [
      'Skrifaðu jöfnu sem sýnir hvaða jónir verða til þegar saltið leysist upp.',
      `Reiknaðu mólstyrk ${formula}.`,
      'Hver er mólstyrkur hvorrar jónar?',
    ],
    solution: [
      `a) {${formula}(s) → ${counted(cation)}(aq) + ${counted(anion)}(aq)}`,
      `b) {${grams.text} g / ${mass.text} g/mól = ${moles.text} mól}`,
      `{${moles.text} mól / ${litres.text} L = ${molarity.text} M}`,
      `c) ${ionLine(cation)}`,
      ionLine(anion),
    ],
    checks: [
      {
        id: 'jafna',
        text: `Jafnan sýnir ${cation.count} ${cation.formula} og ${anion.count} ${anion.formula} með réttum hleðslum.`,
      },
      {
        id: 'heil',
        text: `Ég skrifaði ${anion.formula} sem eina jón. Hún brotnar ekki í ${given.elements}.`,
      },
      { id: 'litrar', text: 'Ég deildi með lítrum, ekki mL.' },
      { id: 'thrir', text: given.factorCheck },
    ],
  };
};

const JONIR: readonly PaperTask[] = [
  ionTask({
    id: 'jonir',
    formula: 'Na₃PO₄',
    of: 'natríumfosfati',
    grams: 8.2,
    volume: 250,
    cation: { formula: 'Na⁺', count: 3 },
    anion: { formula: 'PO₄³⁻', count: 1 },
    elements: 'P og O',
    factorCheck: 'Ég margfaldaði með 3 fyrir Na⁺ en ekki fyrir PO₄³⁻.',
  }),
  ionTask({
    id: 'jonir-2',
    formula: 'Al₂(SO₄)₃',
    of: 'álsúlfati',
    grams: 6.5,
    volume: 500,
    cation: { formula: 'Al³⁺', count: 2 },
    anion: { formula: 'SO₄²⁻', count: 3 },
    elements: 'S og O',
    factorCheck: 'Ég margfaldaði með 2 fyrir Al³⁺ og með 3 fyrir SO₄²⁻.',
  }),
  ionTask({
    id: 'jonir-3',
    formula: 'K₂CO₃',
    of: 'kalíumkarbónati',
    grams: 4.2,
    volume: 100,
    cation: { formula: 'K⁺', count: 2 },
    anion: { formula: 'CO₃²⁻', count: 1 },
    elements: 'C og O',
    factorCheck: 'Ég margfaldaði með 2 fyrir K⁺ en ekki fyrir CO₃²⁻.',
  }),
];

export const PAPER_TASKS: readonly PaperSlot[] = [UTBUA, THYNNING, JONIR];
