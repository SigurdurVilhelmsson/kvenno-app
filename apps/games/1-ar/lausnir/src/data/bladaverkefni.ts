import { molarMass, toDecimals, toFigures, type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// -------------------------------------------------------- 1. make a solution

const KNO3 = molarMass('KNO₃');
const flask = 250;
const knoM = toDecimals(0.15, 3);
const knoMoles = toFigures(knoM.value * (flask / 1000));

const UTBUA: PaperTask = {
  id: 'utbua',
  heading: 'Útbúðu lausn úr föstu efni',
  task: [
    `Þú átt að útbúa ${flask} mL af ${knoM.text} M lausn af kalíumnítrati, KNO₃. Þú hefur fast efnið, vog, bikarglas og ${flask} mL mæliflösku.`,
  ],
  parts: ['Hve mörg grömm af KNO₃ þarftu?', 'Lýstu skref fyrir skref hvernig þú útbýrð lausnina.'],
  solution: [
    `a) {n = ${knoM.text} mól/L × 0,250 L} {= ${knoMoles.text} mól}`,
    `{m = ${knoMoles.text} mól × ${KNO3.text} g/mól} {= ${toFigures(knoMoles.value * KNO3.value).text} g}`,
    'b) Vigtaðu efnið. Leystu það upp í bikarglasi í minna vatni en 250 mL. Helltu lausninni í mæliflöskuna.',
    'Skolaðu bikarglasið með vatni og helltu skolvatninu líka í flöskuna. Fylltu með vatni að strikinu. Lokaðu flöskunni og blandaðu vel.',
  ],
  checks: [
    { id: 'litrar', text: 'Ég breytti 250 mL í 0,250 L.' },
    { id: 'einingar', text: 'Einingar eru við allar tölur í útreikningnum.' },
    { id: 'uppleyst', text: 'Efnið er leyst upp áður en flaskan er fyllt.' },
    { id: 'strik', text: 'Ég fyllti að strikinu. Ég bætti ekki 250 mL af vatni við saltið.' },
    { id: 'skola', text: 'Ég skolaði bikarglasið í flöskuna, svo ekkert salt tapist.' },
  ],
};

// ------------------------------------------------------------------ 2. dilute

const stock = toDecimals(2.5, 2);
const wanted = toDecimals(0.4, 3);
const total = 100;
const take = toFigures((wanted.value * total) / stock.value);
export const DILUTION = { stock, wanted, total, take };

const THYNNING: PaperTask = {
  id: 'thynning',
  heading: 'Þynntu stofnlausn',
  task: [
    `Þú átt ${stock.text} M stofnlausn af NaCl og þarft ${total} mL af ${wanted.text} M lausn.`,
  ],
  parts: [
    'Hve marga mL af stofnlausninni þarftu?',
    'Hvers vegna eru mólin af NaCl jafn mörg fyrir og eftir þynninguna, þótt mólstyrkurinn lækki?',
  ],
  solution: [
    'a) {M₁V₁ = M₂V₂}',
    `{V₁ = ${wanted.text} M × ${total} mL / ${stock.text} M} {= ${take.text} mL}`,
    'b) Aðeins vatni er bætt við. Allt saltið sem var í stofnlausninni er enn í flöskunni, svo mólin eru jafn mörg. Þau eru nú í stærra rúmmáli og þess vegna eru færri mól í hverjum lítra.',
  ],
  checks: [
    { id: 'jafna', text: 'Jafnan er á blaðinu áður en tölurnar eru settar inn.' },
    { id: 'hvad', text: 'Ég merkti hvor talan á við stofnlausnina og hvor við þynntu lausnina.' },
    { id: 'staerd', text: 'Ég gáði hvort V₁ væri minna en 100 mL.' },
    { id: 'vatn', text: 'Ég skrifaði að aðeins vatni er bætt við.' },
    { id: 'rummal', text: 'Ég skrifaði að sömu mól eru í stærra rúmmáli.' },
  ],
};

// ------------------------------------------------------- 3. ions in a solution

const NA3PO4 = molarMass('Na₃PO₄');
const saltGrams = toDecimals(8.2, 2);
const saltMoles = toFigures(saltGrams.value / NA3PO4.value);
const saltM = toFigures(saltMoles.value / 0.25);

const JONIR: PaperTask = {
  id: 'jonir',
  heading: 'Styrkur jóna í lausn',
  task: [
    `${saltGrams.text} g af natríumfosfati, Na₃PO₄, eru leyst upp í vatni og fyllt að 250 mL.`,
  ],
  parts: [
    'Skrifaðu jöfnu sem sýnir hvaða jónir verða til þegar saltið leysist upp.',
    'Reiknaðu mólstyrk Na₃PO₄.',
    'Hver er mólstyrkur hvorrar jónar?',
  ],
  solution: [
    'a) {Na₃PO₄(s) → 3Na⁺(aq) + PO₄³⁻(aq)}',
    `b) {${saltGrams.text} g / ${NA3PO4.text} g/mól = ${saltMoles.text} mól}`,
    `{${saltMoles.text} mól / 0,250 L = ${saltM.text} M}`,
    `c) {Na⁺: 3 × ${saltM.text} M = ${toDecimals(3 * saltM.value, 3).text} M}`,
    `{PO₄³⁻: 1 × ${saltM.text} M = ${saltM.text} M}`,
  ],
  checks: [
    { id: 'jafna', text: 'Jafnan sýnir 3 Na⁺ og 1 PO₄³⁻ með réttum hleðslum.' },
    { id: 'heil', text: 'Ég skrifaði PO₄³⁻ sem eina jón. Hún brotnar ekki í P og O.' },
    { id: 'litrar', text: 'Ég deildi með lítrum, ekki mL.' },
    { id: 'thrir', text: 'Ég margfaldaði með 3 fyrir Na⁺ en ekki fyrir PO₄³⁻.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [UTBUA, THYNNING, JONIR];
