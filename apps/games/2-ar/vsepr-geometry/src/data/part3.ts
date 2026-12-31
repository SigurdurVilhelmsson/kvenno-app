/**
 * Part 3's sixteen questions on svigrúmablöndun, σ- and π-tengi and skautun.
 *
 * A wrong option's reason is what a student reads after a first wrong try, so it says what the
 * option would mean and never names the right one. The right option's reason and
 * `conceptExplanation` come with the last verdict.
 */
import type { SkautunItem } from './skautun';

export interface Part3Question {
  id: number;
  type: 'hybridization' | 'polarity' | 'multi_center' | 'sigma_pi' | 'dipole';
  formula: string;
  name: string;
  question: string;
  /** The formula with its bonds drawn, where the question is about them. */
  lewisStructure?: string;
  /** The regions on the atom asked about: the blend drawn with the last verdict. */
  regions?: number;
  /** The molecule whose bond moments are drawn and added with the last verdict. */
  added?: SkautunItem;
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  hint: string;
  conceptExplanation: string;
}

const CARBON_DIOXIDE: SkautunItem = {
  id: 'co2',
  formula: 'CO₂',
  name: 'Koldíoxíð',
  shape: 'linear',
  central: 'C',
  outer: ['O', 'O'],
  bonds: [2, 2],
  lonePairs: 0,
  ends: ['C', 'O'],
};
const WATER: SkautunItem = {
  id: 'h2o',
  formula: 'H₂O',
  name: 'Vatn',
  shape: 'bent',
  central: 'O',
  outer: ['H', 'H'],
  lonePairs: 2,
  ends: ['O', 'H'],
};
const BORON_TRIFLUORIDE: SkautunItem = {
  id: 'bf3',
  formula: 'BF₃',
  name: 'Bórtríflúoríð',
  shape: 'trigonal-planar',
  central: 'B',
  outer: ['F', 'F', 'F'],
  lonePairs: 0,
  ends: ['B', 'F'],
};
const CHLOROFORM: SkautunItem = {
  id: 'chcl3',
  formula: 'CHCl₃',
  name: 'Klóróform',
  shape: 'tetrahedral',
  central: 'C',
  outer: ['H', 'Cl', 'Cl', 'Cl'],
  lonePairs: 0,
  ends: ['H', 'Cl'],
};
const CARBON_TETRACHLORIDE: SkautunItem = {
  id: 'ccl4',
  formula: 'CCl₄',
  name: 'Koltetraklóríð',
  shape: 'tetrahedral',
  central: 'C',
  outer: ['Cl', 'Cl', 'Cl', 'Cl'],
  lonePairs: 0,
  ends: ['C', 'Cl'],
};

/** The opening page's pair: alike in formula, unlike in shape. No question asks about either. */
export const EXAMPLE_NONPOLAR: SkautunItem = {
  id: 'bef2',
  formula: 'BeF₂',
  name: 'Beryllíumflúoríð',
  shape: 'linear',
  central: 'Be',
  outer: ['F', 'F'],
  lonePairs: 0,
  ends: ['Be', 'F'],
};
export const EXAMPLE_POLAR: SkautunItem = {
  id: 'of2',
  formula: 'OF₂',
  name: 'Súrefnisdíflúoríð',
  shape: 'bent',
  central: 'O',
  outer: ['F', 'F'],
  lonePairs: 2,
  ends: ['O', 'F'],
};

const regionsReason = (name: string, regions: number) =>
  `${name}-svigrúmablöndun er á atómi með ${regions} svæði rafeindaþéttleika.`;

const BOOK = '(Efnafræði 2e, kafli 8, „Margföld tengi“)';

export const LEVEL3_CHALLENGES: readonly Part3Question[] = [
  {
    id: 1,
    type: 'hybridization',
    formula: 'CH₄',
    name: 'Metan',
    question: 'Hvaða svigrúmablöndun hefur kolefnið í CH₄?',
    regions: 4,
    options: [
      { id: 'a', text: 'sp', correct: false, explanation: regionsReason('sp', 2) },
      { id: 'b', text: 'sp²', correct: false, explanation: regionsReason('sp²', 3) },
      {
        id: 'c',
        text: 'sp³',
        correct: true,
        explanation:
          'Tengin fjögur eru fjögur svæði rafeindaþéttleika, svo fjögur svigrúm blandast: eitt s og þrjú p.',
      },
      { id: 'd', text: 'sp³d', correct: false, explanation: regionsReason('sp³d', 5) },
    ],
    hint: 'Teldu svæði rafeindaþéttleika á kolefninu. 2 svæði gefa sp, 3 svæði sp² og 4 svæði sp³.',
    conceptExplanation:
      'Svigrúm atómsins blandast og úr þeim verða jafnmörg blendingssvigrúm. Eitt þeirra er fyrir hvert svæði rafeindaþéttleika, hvort sem svæðið er tengi eða ótengt par.',
  },
  {
    id: 2,
    type: 'hybridization',
    formula: 'CO₂',
    name: 'Koldíoxíð',
    question: 'Hvaða svigrúmablöndun hefur kolefnið í CO₂?',
    regions: 2,
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: true,
        explanation:
          'Tvítengin tvö eru tvö svæði rafeindaþéttleika, svo tvö svigrúm blandast: eitt s og eitt p.',
      },
      { id: 'b', text: 'sp²', correct: false, explanation: regionsReason('sp²', 3) },
      { id: 'c', text: 'sp³', correct: false, explanation: regionsReason('sp³', 4) },
      {
        id: 'd',
        text: 'Engin svigrúmablöndun',
        correct: false,
        explanation: 'Svigrúm kolefnis eru alltaf blönduð þegar það er í sameind.',
      },
    ],
    hint: 'Tvítengi er eitt svæði rafeindaþéttleika.',
    conceptExplanation:
      'Í CO₂ hefur kolefnið tvö tvítengi. Hvort þeirra er eitt svæði rafeindaþéttleika, svo svæðin eru tvö og sameindin er línuleg.',
  },
  {
    id: 3,
    type: 'hybridization',
    formula: 'NH₃',
    name: 'Ammóníak',
    question: 'Hvaða svigrúmablöndun hefur nitrið í NH₃?',
    regions: 4,
    options: [
      { id: 'a', text: 'sp', correct: false, explanation: regionsReason('sp', 2) },
      { id: 'b', text: 'sp²', correct: false, explanation: regionsReason('sp²', 3) },
      {
        id: 'c',
        text: 'sp³',
        correct: true,
        explanation: 'Þrjú tengi og eitt ótengt par eru fjögur svæði rafeindaþéttleika.',
      },
      { id: 'd', text: 'sp³d', correct: false, explanation: regionsReason('sp³d', 5) },
    ],
    hint: 'Mundu að ótengt par er líka svæði rafeindaþéttleika.',
    conceptExplanation:
      'Ótengda parið á nitrinu er í einu af blendingssvigrúmunum fjórum. Þess vegna er svigrúmablöndunin sp³ þótt sameindin sé þríhyrningslaga pýramídi en ekki ferflötungur.',
  },
  {
    id: 4,
    type: 'hybridization',
    formula: 'SF₆',
    name: 'Brennisteinshexaflúoríð',
    question: 'Hvaða svigrúmablöndun hefur brennisteinninn í SF₆?',
    regions: 6,
    options: [
      { id: 'a', text: 'sp³', correct: false, explanation: regionsReason('sp³', 4) },
      { id: 'b', text: 'sp³d', correct: false, explanation: regionsReason('sp³d', 5) },
      {
        id: 'c',
        text: 'sp³d²',
        correct: true,
        explanation:
          'Tengin sex eru sex svæði rafeindaþéttleika, svo sex svigrúm blandast: eitt s, þrjú p og tvö d.',
      },
      {
        id: 'd',
        // Was sp³d² written in complex-ion notation, graded wrong while its own explanation
        // called the two the same (decisions item 68). This one is plainly wrong.
        text: 'sp³d³',
        correct: false,
        explanation: regionsReason('sp³d³', 7),
      },
    ],
    hint: 'Teldu tengin. s- og p-svigrúmin eru aðeins fjögur, svo hér þarf líka d-svigrúm.',
    conceptExplanation:
      's- og p-svigrúmin í hvolfinu eru aðeins fjögur. Séu svæðin fleiri þarf líka d-svigrúm: 5 svæði gefa sp³d og 6 svæði sp³d². Það á aðeins við um frumefni í 3. lotu eða neðar.',
  },
  {
    id: 5,
    type: 'polarity',
    formula: 'H₂O',
    name: 'Vatn',
    question: 'Er vatn (H₂O) skautuð eða óskautuð sameind?',
    added: WATER,
    options: [
      {
        id: 'a',
        text: 'Skautuð',
        correct: true,
        explanation: 'Sameindin er bogin, svo tvískautsvægi tengjanna jafnast ekki út.',
      },
      {
        id: 'b',
        text: 'Óskautuð',
        correct: false,
        explanation: 'O–H-tengin eru skautuð. Jafnast tvískautsvægi tengjanna út í boginni lögun?',
      },
      {
        id: 'c',
        text: 'Fer eftir hitastigi',
        correct: false,
        explanation: 'Atómin og lögunin ráða því hvort sameind er skautuð, ekki hitastigið.',
      },
      {
        id: 'd',
        text: 'Fer eftir magni vatnsins',
        correct: false,
        explanation: 'Hver sameind er eins, hvort sem þær eru margar eða fáar.',
      },
    ],
    hint: 'Hugsaðu um lögunina. Í hvaða áttir vísa tvískautsvægi tengjanna tveggja?',
    conceptExplanation:
      'Í vatni eru tvö skautuð O–H-tengi og hornið milli þeirra er 104,5°. Tvískautsvægi tengjanna vísa bæði að súrefninu en ekki í gagnstæðar áttir. Summa þeirra er því ekki núll og sameindin er skautuð.',
  },
  {
    id: 6,
    type: 'polarity',
    formula: 'CO₂',
    name: 'Koldíoxíð',
    question: 'Er CO₂ skautuð eða óskautuð sameind?',
    added: CARBON_DIOXIDE,
    options: [
      {
        id: 'a',
        text: 'Skautuð',
        correct: false,
        explanation:
          'C=O-tengin eru skautuð, en lögunin ræður líka. Í hvaða áttir vísa tvískautsvægi tengjanna?',
      },
      {
        id: 'b',
        text: 'Óskautuð',
        correct: true,
        explanation:
          'Sameindin er línuleg, svo tvískautsvægi tengjanna tveggja vísa í gagnstæðar áttir og jafnast út.',
      },
      {
        id: 'c',
        text: 'Lítillega skautuð',
        correct: false,
        explanation:
          'Annaðhvort jafnast tvískautsvægi tengjanna alveg út eða ekki. Í hvaða áttir vísa þau?',
      },
      {
        id: 'd',
        text: 'Fer eftir þrýstingi',
        correct: false,
        explanation: 'Atómin og lögunin ráða því hvort sameind er skautuð, ekki þrýstingurinn.',
      },
    ],
    hint: 'Sameindin er línuleg. Í hvaða áttir vísa tvískautsvægi tengjanna tveggja?',
    conceptExplanation:
      'Hvort C=O-tengi er skautað, því súrefni er rafneikvæðara en kolefni. Tvískautsvægi tengjanna eru jafnstór og hornið milli þeirra er 180°, svo summa þeirra er núll.',
  },
  {
    id: 7,
    type: 'polarity',
    formula: 'BF₃',
    name: 'Bórtríflúoríð',
    question: 'Er BF₃ skautuð eða óskautuð sameind?',
    added: BORON_TRIFLUORIDE,
    options: [
      {
        id: 'a',
        text: 'Skautuð vegna flúoratómanna',
        correct: false,
        explanation:
          'B–F-tengin eru skautuð, en lögunin ræður líka. Í hvaða áttir vísa tvískautsvægi tengjanna?',
      },
      {
        id: 'b',
        text: 'Óskautuð vegna samhverfu',
        correct: true,
        explanation: 'Þrjú jafnstór tvískautsvægi með 120° á milli jafnast út.',
      },
      {
        id: 'c',
        text: 'Skautuð vegna bóratómsins',
        correct: false,
        explanation:
          'Eitt atóm ræður ekki skautuninni. Í hvaða áttir vísa tvískautsvægi tengjanna þriggja?',
      },
      {
        id: 'd',
        text: 'Skautuð í eina átt en óskautuð í aðra',
        correct: false,
        explanation: 'Sameind hefur eitt tvískautsvægi, summu allra tvískautsvægja tengjanna.',
      },
    ],
    hint: 'Tengin eru þrjú og öll eins. Lögunin er þríhyrningslaga og flöt, með 120° á milli tengja.',
    conceptExplanation:
      'B–F-tengin eru öll jafnskautuð og liggja í einu plani með 120° á milli. Tvískautsvægi tengjanna þriggja vísa hvert í sína átt og summa þeirra er núll.',
  },
  {
    id: 8,
    type: 'polarity',
    formula: 'CHCl₃',
    name: 'Klóróform',
    question: 'Er CHCl₃ (klóróform) skautuð eða óskautuð sameind?',
    added: CHLOROFORM,
    options: [
      {
        id: 'a',
        text: 'Óskautuð vegna ferflötungs',
        correct: false,
        explanation:
          'Í ferflötungi jafnast fjögur eins tengi út. Eru tengin fjögur í CHCl₃ öll eins?',
      },
      {
        id: 'b',
        text: 'Skautuð vegna ósamhverfu',
        correct: true,
        explanation:
          'Eitt tengið er C–H og þrjú eru C–Cl. Tvískautsvægi tengjanna eru ekki öll eins, svo þau jafnast ekki út.',
      },
      {
        id: 'c',
        text: 'Óskautuð, því aðeins C–H-tengið er skautað',
        correct: false,
        explanation: 'C–Cl-tengin eru líka skautuð, því klór er rafneikvæðara en kolefni.',
      },
      {
        id: 'd',
        text: 'Fer eftir leysi',
        correct: false,
        explanation: 'Atómin og lögunin ráða því hvort sameind er skautuð, ekki leysirinn.',
      },
    ],
    hint: 'Berðu CHCl₃ saman við CH₄, sem er óskautuð. Hvað er öðruvísi?',
    conceptExplanation:
      'Í CH₄ eru tengin fjögur öll eins, svo að tvískautsvægi tengjanna jafnast út. Í CHCl₃ er eitt vetnisatóm og þrjú klóratóm. Summa tvískautsvægja tengjanna vísar að klóratómunum og sameindin er skautuð.',
  },
  {
    id: 9,
    type: 'multi_center',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C=CH₂',
    question: 'Hvaða svigrúmablöndun hafa kolefnin tvö í C₂H₄ (eteni)?',
    regions: 3,
    options: [
      { id: 'a', text: 'sp', correct: false, explanation: regionsReason('sp', 2) },
      {
        id: 'b',
        text: 'sp²',
        correct: true,
        explanation:
          'Hvort kolefni hefur þrjú svæði rafeindaþéttleika: tvö C–H-tengi og eitt C=C-tengi.',
      },
      { id: 'c', text: 'sp³', correct: false, explanation: regionsReason('sp³', 4) },
      {
        id: 'd',
        text: 'Hvort sína svigrúmablöndunina',
        correct: false,
        explanation: 'Bæði kolefnin hafa sömu tengi: tvö við vetni og eitt tvítengi.',
      },
    ],
    hint: 'Teldu svæðin í kringum annað kolefnið. Tvítengið er eitt svæði.',
    conceptExplanation:
      'Svæðin eru talin á hverju miðatómi fyrir sig. Hér eru kolefnin eins, svo svigrúmablöndunin er sú sama á báðum. Öll sex atómin liggja í einu plani.',
  },
  {
    id: 10,
    type: 'multi_center',
    formula: 'C₂H₂',
    name: 'Etýn (asetýlen)',
    lewisStructure: 'H–C≡C–H',
    question: 'Hvaða svigrúmablöndun hafa kolefnin tvö í C₂H₂ (etýni)?',
    regions: 2,
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: true,
        explanation:
          'Hvort kolefni hefur tvö svæði rafeindaþéttleika: eitt C–H-tengi og eitt C≡C-tengi.',
      },
      { id: 'b', text: 'sp²', correct: false, explanation: regionsReason('sp²', 3) },
      { id: 'c', text: 'sp³', correct: false, explanation: regionsReason('sp³', 4) },
      {
        id: 'd',
        text: 'Engin svigrúmablöndun',
        correct: false,
        explanation: 'Svigrúm kolefnis eru alltaf blönduð þegar það er í sameind.',
      },
    ],
    hint: 'Teldu svæðin í kringum annað kolefnið. Þrítengi er líka eitt svæði.',
    conceptExplanation:
      'Þrítengið milli kolefnanna er eitt svæði rafeindaþéttleika. Hvort kolefni hefur því 2 svæði með 180° á milli og sameindin er línuleg.',
  },
  // σ and π bonds (book ch. 8.3, m68746, Margföld tengi): the molecules of the two questions
  // above, now asked what their bonds are made of. The book's counts: ethene has five σ bonds and
  // one π bond, ethyne three σ and two π.
  {
    id: 13,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C=CH₂',
    question: 'Hve mörg σ-tengi og π-tengi eru í C₂H₄?',
    options: [
      {
        id: 'a',
        text: '5 σ-tengi og 1 π-tengi',
        correct: true,
        explanation:
          'Fjögur C–H-tengi og eitt σ-tengi milli kolefnanna eru fimm σ-tengi. Tvítengið bætir við einu π-tengi.',
      },
      {
        id: 'b',
        text: '6 σ-tengi og 0 π-tengi',
        correct: false,
        explanation:
          'Tvítengi er ekki tvö σ-tengi. Aðeins eitt tengi getur legið á tengiásnum milli tveggja atóma.',
      },
      {
        id: 'c',
        text: '4 σ-tengi og 2 π-tengi',
        correct: false,
        explanation: 'Tvítengi er eitt σ-tengi og eitt π-tengi, ekki tvö π-tengi.',
      },
      {
        id: 'd',
        text: '4 σ-tengi og 1 π-tengi',
        correct: false,
        explanation:
          'Hér gleymdist σ-tengið milli kolefnanna. Í hverju margföldu tengi er líka eitt σ-tengi.',
      },
    ],
    hint: 'Hvert eintengi er eitt σ-tengi. Tvítengi er eitt σ-tengi og eitt π-tengi.',
    conceptExplanation: `Hvort kolefni í eteni er sp²-blandað. sp²-svigrúmin mynda fimm σ-tengi: fjögur C–H og eitt C–C. Eftir er eitt óblandað p-svigrúm á hvoru kolefni. Þau skarast hlið við hlið og mynda eitt π-tengi ${BOOK}.`,
  },
  {
    id: 14,
    type: 'sigma_pi',
    formula: 'C₂H₂',
    name: 'Etýn (asetýlen)',
    lewisStructure: 'H–C≡C–H',
    question: 'Hve mörg σ-tengi og π-tengi eru í C₂H₂?',
    options: [
      {
        id: 'a',
        text: '3 σ-tengi og 2 π-tengi',
        correct: true,
        explanation:
          'Tvö C–H-tengi og eitt σ-tengi milli kolefnanna eru þrjú σ-tengi. Þrítengið bætir við tveimur π-tengjum.',
      },
      {
        id: 'b',
        text: '2 σ-tengi og 3 π-tengi',
        correct: false,
        explanation:
          'Þrítengi er ekki þrjú π-tengi. Eitt þeirra liggur á tengiásnum og er σ-tengi.',
      },
      {
        id: 'c',
        text: '5 σ-tengi og 0 π-tengi',
        correct: false,
        explanation:
          'Þrítengi er ekki þrjú σ-tengi. Aðeins eitt tengi getur legið á tengiásnum milli tveggja atóma.',
      },
      {
        id: 'd',
        text: '3 σ-tengi og 1 π-tengi',
        correct: false,
        explanation:
          'Eitt π-tengi er í tvítengi. Hve mörg óblönduð p-svigrúm eru á sp-blönduðu kolefni?',
      },
    ],
    hint: 'Þrítengi er eitt σ-tengi og tvö π-tengi.',
    conceptExplanation: `Hvort kolefni í etýni er sp-blandað. sp-svigrúmin mynda þrjú σ-tengi: tvö C–H og eitt C–C. Eftir eru tvö óblönduð p-svigrúm á hvoru kolefni. Þau skarast hlið við hlið og mynda tvö π-tengi ${BOOK}.`,
  },
  {
    id: 15,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C=CH₂',
    question: 'Hvernig myndast π-tengið í C₂H₄?',
    options: [
      {
        id: 'a',
        text: 'Óblönduð p-svigrúm skarast hlið við hlið, fyrir ofan og neðan tengiásinn',
        correct: true,
        explanation:
          'Eitt p-svigrúm á hvoru kolefni tók ekki þátt í svigrúmablönduninni. Þau standa samsíða og skarast hlið við hlið.',
      },
      {
        id: 'b',
        text: 'sp²-svigrúm skarast enda á enda á tengiásnum',
        correct: false,
        explanation: 'Þannig myndast σ-tengið milli kolefnanna. π-tengið liggur ekki á ásnum.',
      },
      {
        id: 'c',
        text: 'sp²-svigrúm kolefnis skarast við s-svigrúm vetnis',
        correct: false,
        explanation: 'Þannig myndast σ-tengin milli kolefnis og vetnis.',
      },
      {
        id: 'd',
        text: 's-svigrúm kolefnanna skarast',
        correct: false,
        explanation:
          's-svigrúm kolefnanna blönduðust og eru hluti af sp²-svigrúmunum. Þau mynda ekki tengi ein og sér.',
      },
    ],
    hint: 'Í sp²-svigrúmablöndun blandast eitt s-svigrúm og tvö p-svigrúm. Hvaða svigrúm er þá eftir?',
    conceptExplanation: `σ-tengi liggur á tengiásnum og myndast þegar svigrúm skarast enda á enda. π-tengi myndast þegar óblönduð p-svigrúm skarast hlið við hlið. Það er í tveimur hlutum, fyrir ofan og neðan plan σ-tengjanna ${BOOK}.`,
  },
  {
    id: 16,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C=CH₂',
    question:
      'Hlutar sameindar geta auðveldlega snúist um C–C-eintengi en ekki um C=C-tvítengi. Af hverju?',
    options: [
      {
        id: 'a',
        text: 'Snúningur myndi rjúfa hliðarskörun p-svigrúmanna og þar með π-tengið',
        correct: true,
        explanation:
          'π-tengið helst aðeins meðan p-svigrúmin standa samsíða. σ-tengið liggur á ásnum og helst þótt snúið sé.',
      },
      {
        id: 'b',
        text: 'Tvítengið er styttra, svo vetnisatómin rekast saman ef snúið er',
        correct: false,
        explanation: 'Lengdin ræður þessu ekki. Hvernig liggur π-tengið miðað við tengiásinn?',
      },
      {
        id: 'c',
        text: 'Ekkert σ-tengi er í tvítengi',
        correct: false,
        explanation: 'Tvítengi er einmitt eitt σ-tengi og eitt π-tengi.',
      },
      {
        id: 'd',
        text: 'Ótengdu pörin á kolefnunum standa í vegi',
        correct: false,
        explanation: 'Engin ótengd pör eru á kolefnunum í eteni.',
      },
    ],
    hint: 'Hvernig liggur hvort tengið, σ og π, miðað við ásinn milli kolefnanna?',
    conceptExplanation: `Skörun enda á enda breytist ekki þótt snúið sé um ásinn. Við snúning um tvítengi minnkar hliðarskörunin og π-tengið rofnar. Þess vegna er etensameindin flöt ${BOOK}.`,
  },
  {
    id: 11,
    type: 'dipole',
    formula: 'CCl₄',
    name: 'Koltetraklóríð',
    question: 'Öll fjögur C–Cl-tengin í CCl₄ eru skautuð. Af hverju er sameindin samt óskautuð?',
    added: CARBON_TETRACHLORIDE,
    options: [
      {
        id: 'a',
        text: 'C–Cl-tengi eru í raun óskautuð',
        correct: false,
        explanation: 'Klór er rafneikvæðara en kolefni, svo C–Cl-tengin eru skautuð.',
      },
      {
        id: 'b',
        text: 'Ferflötungurinn er samhverfur, svo tvískautsvægi tengjanna jafnast út',
        correct: true,
        explanation:
          'Tvískautsvægi tengjanna fjögurra eru jafnstór og vísa hvert í sitt horn ferflötungsins. Summa þeirra er núll.',
      },
      {
        id: 'c',
        text: 'Klór er ekki nógu rafneikvætt',
        correct: false,
        explanation:
          'Klór er rafneikvæðara en kolefni og það nægir til þess að tengin séu skautuð.',
      },
      {
        id: 'd',
        text: 'Kolefni leiðir ekki rafmagn',
        correct: false,
        explanation: 'Leiðni kemur því ekki við hvort sameind er skautuð.',
      },
    ],
    hint: 'Hugsaðu um lögunina. Í hvaða áttir vísa tvískautsvægi tengjanna fjögurra?',
    conceptExplanation:
      'Sameind með skautuðum tengjum er óskautuð ef tvískautsvægi tengjanna jafnast út. Það gerist þegar tengin eru öll eins og raðast samhverft um miðatómið, eins og hér.',
  },
  {
    id: 12,
    type: 'dipole',
    formula: 'NF₃ og NH₃',
    name: 'Tvær sameindir bornar saman',
    question: 'NF₃ og NH₃ eru báðar þríhyrningslaga pýramídar. Hvor sameindin er skautaðri?',
    options: [
      {
        id: 'a',
        text: 'NF₃ er skautaðri',
        correct: false,
        explanation:
          'Flúor er vissulega rafneikvæðast, en ótengda parið á nitrinu skiptir líka máli. Í hvaða átt vísar það?',
      },
      {
        id: 'b',
        text: 'NH₃ er skautaðri',
        correct: true,
        explanation:
          'Í NH₃ vísa tvískautsvægi tengjanna og ótengda parið í sömu átt. Í NF₃ vísa þau hvort í sína áttina.',
      },
      {
        id: 'c',
        text: 'Þær eru jafnskautaðar',
        correct: false,
        explanation:
          'Tvískautsvægi tengjanna vísa ekki í sömu átt í sameindunum tveimur. Að hvaða atómi vísa þau í hvorri?',
      },
      {
        id: 'd',
        text: 'Hvorug er skautuð',
        correct: false,
        explanation:
          'Í pýramída jafnast tvískautsvægi tengjanna þriggja ekki út, svo báðar eru skautaðar.',
      },
    ],
    hint: 'Hugsaðu um ótengda parið á nitrinu. Í hvaða átt vísar það og í hvaða átt vísa tvískautsvægi tengjanna?',
    conceptExplanation:
      // Brown's convention: a bond dipole points toward the δ− atom. The old text had the N-H
      // dipoles pointing away from N and the lone pair "also up", which cannot both hold
      // (decisions item 69).
      'Tvískautsvægi efnatengis vísar að rafneikvæðara atóminu. Í NH₃ er það nitrið, svo tvískautsvægi tengjanna vísa að nitrinu, í sömu átt og ótengda parið. Framlögin leggjast saman og sameindin er mjög skautuð. Í NF₃ er flúor rafneikvæðara, svo tvískautsvægi tengjanna vísa frá nitrinu, í gagnstæða átt við ótengda parið. Framlögin jafnast að hluta út og sameindin er aðeins lítillega skautuð.',
  },
];

/**
 * EFNA2EH05 teaches skautun; svigrúmablöndun and σ- and π-tengi belong to EFNA3LÍ05 (Siggi,
 * 2026-12-31). So the part counts these six, and the other ten follow the result as Ítarefni.
 * Opened from the Year 3 list, all sixteen are counted in the order above.
 */
const isPolarity = ({ type }: Part3Question) => type === 'polarity' || type === 'dipole';
export const LEVEL3_TAUGHT: Part3Question[] = LEVEL3_CHALLENGES.filter(isPolarity);
export const LEVEL3_EXTRAS: Part3Question[] = LEVEL3_CHALLENGES.filter((q) => !isPolarity(q));

/**
 * The skautun card's worked examples. Three of the four are molecules the questions ask about,
 * so the one on screen is held back until its question is settled: otherwise the card would
 * give the answer.
 */
export const POLARITY_EXAMPLES: readonly { formula: string; text: string }[] = [
  { formula: 'CO₂', text: 'CO₂ er línuleg og óskautuð.' },
  { formula: 'H₂O', text: 'H₂O er bogin og skautuð.' },
  { formula: 'CCl₄', text: 'CCl₄ er ferflötungslaga og óskautuð. Tengin fjögur eru eins.' },
  { formula: 'CHCl₃', text: 'CHCl₃ er ferflötungslaga og skautuð. Tengin fjögur eru ekki eins.' },
];

/** Every kind of question carries one grey chip: green and red belong to the verdict panel. */
export const TYPE_LABEL: Record<Part3Question['type'], string> = {
  hybridization: 'Svigrúmablöndun',
  polarity: 'Skautun',
  multi_center: 'Mörg miðatóm',
  sigma_pi: 'σ- og π-tengi',
  dipole: 'Tvískautsvægi',
};
