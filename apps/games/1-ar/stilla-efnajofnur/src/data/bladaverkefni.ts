import { type PaperSlot, type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

const STILLING: PaperTask = {
  id: 'stilling',
  heading: 'Stilltu og sýndu talninguna',
  task: ['Ál og járnoxíð hvarfast við háan hita. Óstillta jafnan er {Al + Fe₃O₄ → Al₂O₃ + Fe}.'],
  parts: [
    'Stilltu jöfnuna með lægstu heilu stuðlum.',
    'Sýndu í töflu að jafn mörg atóm séu af hverju frumefni báðum megin við örina.',
  ],
  solution: [
    'a) Byrjum á súrefni. Í Fe₃O₄ eru 4 O og í Al₂O₃ eru 3 O. Lægsta talan sem bæði 4 og 3 ganga upp í er 12, svo stuðlarnir eru 3 og 4.',
    'Þá eru {3 × 3 = 9} Fe vinstra megin og {4 × 2 = 8} Al hægra megin.',
    '{8Al + 3Fe₃O₄ → 4Al₂O₃ + 9Fe}',
    'b) Taflan efst sýnir talninguna. Stuðullinn er margfaldaður með tölunni í formúlunni.',
  ],
  checks: [
    { id: 'formulur', text: 'Formúlurnar eru óbreyttar. Ég bætti aðeins við stuðlum.' },
    { id: 'studlar', text: 'Stuðlarnir eru 8, 3, 4 og 9.' },
    { id: 'tafla', text: 'Taflan sýnir fjölda Al, Fe og O báðum megin.' },
    { id: 'laegstu', text: 'Ég gáði hvort hægt væri að deila öllum stuðlunum með sömu tölu.' },
  ],
};

const STILLING_2: PaperTask = {
  id: 'stilling-2',
  heading: STILLING.heading,
  task: [
    'Mangan er unnið með því að láta ál hvarfast við brúnstein, MnO₂. Óstillta jafnan er {Al + MnO₂ → Al₂O₃ + Mn}.',
  ],
  parts: STILLING.parts,
  solution: [
    'a) Byrjum á súrefni. Í MnO₂ eru 2 O og í Al₂O₃ eru 3 O. Lægsta talan sem bæði 2 og 3 ganga upp í er 6, svo stuðlarnir eru 3 og 2.',
    'Þá eru 3 Mn vinstra megin og {2 × 2 = 4} Al hægra megin.',
    '{4Al + 3MnO₂ → 2Al₂O₃ + 3Mn}',
    STILLING.solution[3],
  ],
  checks: [
    STILLING.checks[0],
    { id: 'studlar', text: 'Stuðlarnir eru 4, 3, 2 og 3.' },
    { id: 'tafla', text: 'Taflan sýnir fjölda Al, Mn og O báðum megin.' },
    STILLING.checks[3],
  ],
};

const STILLING_3: PaperTask = {
  id: 'stilling-3',
  heading: STILLING.heading,
  task: [
    'Bórkarbíð, B₄C, er eitt harðasta efni sem til er. Það myndast þegar bóroxíð og kolefni hvarfast við háan hita. Óstillta jafnan er {B₂O₃ + C → B₄C + CO}.',
  ],
  parts: STILLING.parts,
  solution: [
    'a) Byrjum á bór. Í B₂O₃ eru 2 B og í B₄C eru 4 B, svo stuðullinn við B₂O₃ er 2.',
    'Þá eru {2 × 3 = 6} O vinstra megin og stuðullinn við CO er 6. Kolefni er stillt síðast, því það stendur eitt sér: {1 + 6 = 7}.',
    '{2B₂O₃ + 7C → B₄C + 6CO}',
    STILLING.solution[3],
  ],
  checks: [
    STILLING.checks[0],
    { id: 'studlar', text: 'Stuðlarnir eru 2, 7, 1 og 6.' },
    { id: 'tafla', text: 'Taflan sýnir fjölda B, O og C báðum megin.' },
    STILLING.checks[3],
  ],
};

/** The atoms on each side of the balanced equations, as the table of each model answer shows. */
export const COUNTS: Readonly<
  Record<string, readonly { element: string; left: string; right: string }[]>
> = {
  stilling: [
    { element: 'Al', left: '8', right: '4 × 2 = 8' },
    { element: 'Fe', left: '3 × 3 = 9', right: '9' },
    { element: 'O', left: '3 × 4 = 12', right: '4 × 3 = 12' },
  ],
  'stilling-2': [
    { element: 'Al', left: '4', right: '2 × 2 = 4' },
    { element: 'Mn', left: '3', right: '3' },
    { element: 'O', left: '3 × 2 = 6', right: '2 × 3 = 6' },
  ],
  'stilling-3': [
    { element: 'B', left: '2 × 2 = 4', right: '4' },
    { element: 'O', left: '2 × 3 = 6', right: '6' },
    { element: 'C', left: '7', right: '1 + 6 = 7' },
  ],
};

const LYSING: PaperTask = {
  id: 'lysing',
  heading: 'Frá lýsingu að jöfnu',
  task: [
    'Skrifaðu stillta efnajöfnu fyrir hvort hvarf. Sýndu ástand efnanna: (s), (l), (g) eða (aq). Nefndu líka tegund hvarfsins.',
  ],
  parts: [
    'Fast silfuroxíð, Ag₂O, er hitað. Það verður að föstu silfri og súrefnisgasi.',
    'Fljótandi hexan, C₆H₁₄, brennur í súrefni. Þá myndast koldíoxíð og vatnsgufa.',
  ],
  solution: [
    'a) {2Ag₂O(s) → 4Ag(s) + O₂(g)}',
    'Þetta er niðurbrotsefnahvarf: eitt efni verður að tveimur.',
    'b) {2C₆H₁₄(l) + 19O₂(g)} {→ 12CO₂(g) + 14H₂O(g)}',
    'Þetta er brunaefnahvarf: efni hvarfast við súrefni og orka losnar. Fyrst er stillt með {19/2} O₂. Svo eru allir stuðlar tvöfaldaðir.',
  ],
  checks: [
    { id: 'o2', text: 'Súrefni er skrifað O₂, ekki O.' },
    { id: 'astand', text: 'Ástand er við hvert einasta efni.' },
    { id: 'heilar', text: 'Allir stuðlar eru heilar tölur í lægsta hlutfalli.' },
    { id: 'tegund', text: 'Ég nefndi tegund beggja hvarfanna.' },
    { id: 'rok', text: 'Ég skrifaði á hverju ég þekkti tegundina.' },
  ],
};

const LYSING_2: PaperTask = {
  id: 'lysing-2',
  heading: LYSING.heading,
  task: LYSING.task,
  parts: [
    'Fast natríumasíð, NaN₃, er í sumum loftpúðum bíla. Það verður snögglega að föstu natríum og niturgasi.',
    'Fljótandi dekan, C₁₀H₂₂, brennur í súrefni. Þá myndast koldíoxíð og vatnsgufa.',
  ],
  solution: [
    'a) {2NaN₃(s) → 2Na(s) + 3N₂(g)}',
    LYSING.solution[1],
    'b) {2C₁₀H₂₂(l) + 31O₂(g)} {→ 20CO₂(g) + 22H₂O(g)}',
    LYSING.solution[3].replace('{19/2}', '{31/2}'),
  ],
  checks: [
    { id: 'o2', text: 'Nitur er skrifað N₂ og súrefni O₂, ekki N og O.' },
    ...LYSING.checks.slice(1),
  ],
};

const TEIKNING: PaperTask = {
  id: 'teikning',
  heading: 'Teiknaðu jöfnuna',
  task: ['Kolmónoxíð brennur: {2CO + O₂ → 2CO₂}.'],
  parts: [
    'Teiknaðu allar sameindirnar fyrir og eftir hvarfið. Hafðu eina kúlu fyrir hvert atóm og merktu þær.',
    'Nemandi skrifar {CO + O₂ → CO₃} og segir að jafnan sé stillt. Atómin eru jafn mörg báðum megin. Hvað er samt rangt?',
  ],
  solution: [
    'a) Myndin sýnir 2 CO og 1 O₂ fyrir hvarfið og 2 CO₂ eftir það. Kolefni er grátt og súrefni rautt. Báðum megin eru 2 C og 4 O.',
    'b) Nemandinn breytti formúlunni, og þá er þetta annað efni. Við brunann myndast CO₂, ekki CO₃. Þegar jafna er stillt má aðeins breyta stuðlunum, því þeir segja hve margar sameindirnar eru.',
  ],
  checks: [
    { id: 'fjoldi', text: 'Sameindirnar eru þrjár fyrir hvarfið og tvær eftir það.' },
    {
      id: 'adskildar',
      text: 'CO-sameindirnar tvær eru teiknaðar hvor í sínu lagi, ekki sem C₂O₂.',
    },
    { id: 'atom', text: 'Á myndinni eru 2 C og 4 O báðum megin.' },
    { id: 'efni', text: 'Ég skrifaði að önnur formúla táknar annað efni.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  [STILLING, STILLING_2, STILLING_3],
  [LYSING, LYSING_2],
  TEIKNING,
];
