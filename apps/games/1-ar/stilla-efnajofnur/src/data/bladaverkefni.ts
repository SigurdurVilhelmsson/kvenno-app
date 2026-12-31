import { type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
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

/** The atoms on each side of the balanced equation, as the table of the model answer shows. */
export const COUNTS: readonly { element: string; left: string; right: string }[] = [
  { element: 'Al', left: '8', right: '4 × 2 = 8' },
  { element: 'Fe', left: '3 × 3 = 9', right: '9' },
  { element: 'O', left: '3 × 4 = 12', right: '4 × 3 = 12' },
];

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

export const PAPER_TASKS: readonly PaperTask[] = [STILLING, LYSING, TEIKNING];
