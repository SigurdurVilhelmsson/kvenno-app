import { useEffect, useMemo, useRef, useState } from 'react';

import {
  FeedbackPanel,
  HintButton,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  revealSpan,
  shuffleArray,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

interface Level3Props {
  /**
   * Called once, when the result opens: how many of the questions were answered right, out
   * of how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL3_TITLE = 'Stig 3: Svigrúmablöndun og skautun';

interface Challenge {
  id: number;
  type: 'hybridization' | 'polarity' | 'multi_center' | 'sigma_pi' | 'dipole';
  formula: string;
  name: string;
  question: string;
  lewisStructure?: string;
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  hint: string;
  conceptExplanation: string;
}

const challenges: Challenge[] = [
  // Hybridization questions
  {
    id: 1,
    type: 'hybridization',
    formula: 'CH₄',
    name: 'Metan',
    question: 'Hvaða svigrúmablöndun hefur kolefnið í CH₄?',
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: false,
        explanation: 'sp-svigrúmablöndun gefur línulega lögun (2 svæði).',
      },
      {
        id: 'b',
        text: 'sp²',
        correct: false,
        explanation: 'sp²-svigrúmablöndun gefur þríhyrningslaga flata lögun (3 svæði).',
      },
      {
        id: 'c',
        text: 'sp³',
        correct: true,
        explanation: 'Rétt! 4 svæði rafeindaþéttleika = sp³-svigrúmablöndun = ferflötungur.',
      },
      {
        id: 'd',
        text: 'sp³d',
        correct: false,
        explanation: 'sp³d krefst 5 svæða rafeindaþéttleika.',
      },
    ],
    hint: 'Fjöldi svæða rafeindaþéttleika ákvarðar svigrúmablöndunina: 2=sp, 3=sp², 4=sp³...',
    conceptExplanation:
      'Svigrúmablöndun lýsir hvernig svigrúm atómsins blandast saman. Fjöldi blandaðra svigrúma = fjöldi svæða rafeindaþéttleika.',
  },
  {
    id: 2,
    type: 'hybridization',
    formula: 'CO₂',
    name: 'Koldíoxíð',
    question: 'Hvaða svigrúmablöndun hefur kolefnið í CO₂?',
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: true,
        explanation: 'Rétt! 2 svæði rafeindaþéttleika (2 tvítengi) = sp-svigrúmablöndun = línuleg.',
      },
      {
        id: 'b',
        text: 'sp²',
        correct: false,
        explanation: 'sp² gefur þríhyrningslaga flata lögun.',
      },
      { id: 'c', text: 'sp³', correct: false, explanation: 'sp³ gefur ferflötung.' },
      {
        id: 'd',
        text: 'Engin svigrúmablöndun',
        correct: false,
        explanation: 'Kolefni notar alltaf svigrúmablöndun í efnatengjum.',
      },
    ],
    hint: 'Tvítengi telst sem EITT svæði rafeindaþéttleika.',
    conceptExplanation:
      'Í CO₂ hefur kolefni 2 tvítengi við súrefni. Hvert tvítengi telur sem eitt svæði rafeindaþéttleika, svo C hefur 2 svæði og sp-svigrúmablöndun.',
  },
  {
    id: 3,
    type: 'hybridization',
    formula: 'NH₃',
    name: 'Ammóníak',
    question: 'Hvaða svigrúmablöndun hefur nitrið í NH₃?',
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: false,
        explanation: 'sp hefur aðeins 2 svæði rafeindaþéttleika.',
      },
      { id: 'b', text: 'sp²', correct: false, explanation: 'sp² hefur 3 svæði rafeindaþéttleika.' },
      {
        id: 'c',
        text: 'sp³',
        correct: true,
        explanation: 'Rétt! 3 tengi + 1 stakt par = 4 svæði rafeindaþéttleika = sp³.',
      },
      {
        id: 'd',
        text: 'sp³d',
        correct: false,
        explanation: 'sp³d krefst 5 svæða rafeindaþéttleika.',
      },
    ],
    hint: 'Mundu að telja STÖK PÖR sem svæði rafeindaþéttleika líka!',
    conceptExplanation:
      'NH₃ hefur 3 N-H tengi og 1 stakt par á nitri = 4 svæði rafeindaþéttleika = sp³-svigrúmablöndun. Þó sameindin sé þríhyrningslaga pýramídi er svigrúmablöndunin enn sp³.',
  },
  {
    id: 4,
    type: 'hybridization',
    formula: 'SF₆',
    name: 'Brennisteinshexaflúoríð',
    question: 'Hvaða svigrúmablöndun hefur brennisteinninn í SF₆?',
    options: [
      {
        id: 'a',
        text: 'sp³',
        correct: false,
        explanation: 'sp³ hefur aðeins 4 svæði rafeindaþéttleika.',
      },
      {
        id: 'b',
        text: 'sp³d',
        correct: false,
        explanation: 'sp³d hefur 5 svæði rafeindaþéttleika.',
      },
      {
        id: 'c',
        text: 'sp³d²',
        correct: true,
        explanation:
          'Rétt! 6 tengi = 6 svæði rafeindaþéttleika = sp³d²-svigrúmablöndun = áttflötungur.',
      },
      {
        id: 'd',
        // Was sp³d² written in complex-ion notation, graded wrong while its own explanation
        // called the two the same (decisions item 68). This one is plainly wrong.
        text: 'sp³d³',
        correct: false,
        explanation: 'sp³d³ hefur 7 svæði rafeindaþéttleika.',
      },
    ],
    hint: 'S hefur 6 S-F tengi = 6 svæði rafeindaþéttleika. Þetta krefst d-svigrúma.',
    conceptExplanation:
      'Fyrir 5+ svæði rafeindaþéttleika þarf að nota d-svigrúm. 5 svæði = sp³d, 6 svæði = sp³d². Þetta er mögulegt fyrir frumefni í 3. röð og neðar.',
  },
  // Polarity questions
  {
    id: 5,
    type: 'polarity',
    formula: 'H₂O',
    name: 'Vatn',
    question: 'Er vatn (H₂O) skautuð eða óskautuð sameind?',
    options: [
      {
        id: 'a',
        text: 'Skautuð',
        correct: true,
        explanation: 'Rétt! Beygð lögun gerir að verkum að tvískautsvægin jafnast ekki út.',
      },
      {
        id: 'b',
        text: 'Óskautuð',
        correct: false,
        explanation: 'O-H tengin eru skautuð. Jafnast tvískautsvægin út í beygðri lögun?',
      },
      {
        id: 'c',
        text: 'Fer eftir hitastigi',
        correct: false,
        explanation: 'Skautun ákvarðast af efnafræðilegri byggingu, ekki hitastigi.',
      },
      {
        id: 'd',
        text: 'Fer eftir jónstyrk',
        correct: false,
        explanation: 'Jónstyrkur hefur ekki áhrif á sameindarskautun.',
      },
    ],
    hint: 'Hugsaðu um lögunina — ef O-H tvískautsvægin benda í mismunandi áttir, hvað gerist?',
    conceptExplanation:
      'Í H₂O eru tvö skautuð O-H tengi sem benda í mismunandi áttir (104,5° horn). Tvískautsvægin jafnast ekki út → skautuð sameind.',
  },
  {
    id: 6,
    type: 'polarity',
    formula: 'CO₂',
    name: 'Koldíoxíð',
    question: 'Er CO₂ skautuð eða óskautuð sameind?',
    options: [
      {
        id: 'a',
        text: 'Skautuð',
        correct: false,
        explanation:
          'C=O tengin eru skautuð, en lögunin ræður líka. Í hvaða áttir vísa tvískautsvægin?',
      },
      {
        id: 'b',
        text: 'Óskautuð',
        correct: true,
        explanation: 'Rétt! Línuleg lögun (180°) — tvískautsvægin jafnast út.',
      },
      {
        id: 'c',
        text: 'Lítillega skautuð',
        correct: false,
        explanation: 'Skautun er annaðhvort til staðar eða ekki í þessu samhengi.',
      },
      {
        id: 'd',
        text: 'Fer eftir þrýstingi',
        correct: false,
        explanation: 'Þrýstingur hefur ekki áhrif á sameindarskautun.',
      },
    ],
    hint: 'Línuleg lögun — C=O tvískautsvægin vísa í gagnstæðar áttir.',
    conceptExplanation:
      'Hvert C=O tengi er skautað (O er rafneikvæðara). En í línulegri lögun (180°) vísa tvískautsvægin í GAGNSTÆÐAR áttir og hætta við hvort annað → nettó tvískautsvægi = 0.',
  },
  {
    id: 7,
    type: 'polarity',
    formula: 'BF₃',
    name: 'Bórþríflúoríð',
    question: 'Er BF₃ skautuð eða óskautuð sameind?',
    options: [
      {
        id: 'a',
        text: 'Skautuð vegna F atóma',
        correct: false,
        explanation:
          'B-F tengin eru skautuð, en lögunin ræður líka. Í hvaða áttir vísa tvískautsvægin?',
      },
      {
        id: 'b',
        text: 'Óskautuð vegna samhverfu',
        correct: true,
        explanation: 'Rétt! Þríhyrningslaga flatt lögun er samhverf — tvískautsvægin jafnast út.',
      },
      {
        id: 'c',
        text: 'Skautuð vegna bórs',
        correct: false,
        explanation: 'Bór er ekki mjög rafneikvætt miðað við flúor.',
      },
      {
        id: 'd',
        text: 'Misjafnlega skautuð',
        correct: false,
        explanation: 'Sameind er annaðhvort skautuð eða ekki.',
      },
    ],
    hint: 'Þríhyrningslaga flöt lögun (120°): þrjú eins tengi.',
    conceptExplanation:
      'BF₃ er þríhyrningslaga flatt (120° milli allra tengja). Þrjú jafn skautuð B-F tengi draga í þrjár jafnar áttir → kraftarnir jafnast út → óskautuð sameind.',
  },
  {
    id: 8,
    type: 'polarity',
    formula: 'CHCl₃',
    name: 'Klóróform',
    question: 'Er CHCl₃ (klóróform) skautuð eða óskautuð sameind?',
    options: [
      {
        id: 'a',
        text: 'Óskautuð vegna ferflötungs',
        correct: false,
        explanation: 'Ferflötungur er samhverfur, en CHCl₃ hefur mismunandi atóm.',
      },
      {
        id: 'b',
        text: 'Skautuð vegna ósamhverfu',
        correct: true,
        explanation: 'Rétt! C-H og C-Cl hafa mismunandi skautun — ósamhverf dreifing.',
      },
      {
        id: 'c',
        text: 'Aðeins H er skautað',
        correct: false,
        explanation: 'Bæði C-H og C-Cl tengi eru skautuð.',
      },
      {
        id: 'd',
        text: 'Fer eftir leysi',
        correct: false,
        explanation: 'Skautun ákvarðast af byggingu sameindarinnar.',
      },
    ],
    hint: 'Berðu saman CH₄ (óskautuð) við CHCl₃ — hvað er breytt?',
    conceptExplanation:
      'Í CH₄ eru öll 4 tengin eins → samhverf → óskautuð. Í CHCl₃ eru 1 H og 3 Cl — ósamhverf → skautuð. C-Cl tengi draga miklu meira en C-H.',
  },
  // Multi-center molecules
  {
    id: 9,
    type: 'multi_center',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C = CH₂',
    question: 'Hvaða svigrúmablöndun hafa BÆÐI kolefnin í C₂H₄ (eten)?',
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: false,
        explanation: 'sp gefur línulega lögun, en C₂H₄ er slétt.',
      },
      {
        id: 'b',
        text: 'sp²',
        correct: true,
        explanation:
          'Rétt! Hvert C hefur 3 svæði rafeindaþéttleika (2 C-H + 1 C=C) = sp²-svigrúmablöndun.',
      },
      {
        id: 'c',
        text: 'sp³',
        correct: false,
        explanation: 'sp³ krefst 4 svæða rafeindaþéttleika, en hvert C hefur aðeins 3.',
      },
      {
        id: 'd',
        text: 'Mismunandi svigrúmablöndun',
        correct: false,
        explanation: 'Bæði kolefnin eru í nákvæmlega sömu stöðu.',
      },
    ],
    hint: 'Tvítengið C=C telur sem EITT svæði rafeindaþéttleika. Teldu svæðin í kringum hvort C.',
    conceptExplanation:
      'Í C₂H₄ hefur hvert C: 2 tengi við H + 1 tvítengi við hitt C = 3 svæði rafeindaþéttleika = sp²-svigrúmablöndun. Öll atóm liggja í einni sléttu.',
  },
  {
    id: 10,
    type: 'multi_center',
    formula: 'C₂H₂',
    name: 'Etýn (asetýlen)',
    lewisStructure: 'H-C≡C-H',
    question: 'Hvaða svigrúmablöndun hafa kolefnin í C₂H₂ (etýn)?',
    options: [
      {
        id: 'a',
        text: 'sp',
        correct: true,
        explanation:
          'Rétt! Hvert C hefur 2 svæði rafeindaþéttleika (1 C-H + 1 C≡C) = sp-svigrúmablöndun = línuleg.',
      },
      {
        id: 'b',
        text: 'sp²',
        correct: false,
        explanation: 'sp² krefst 3 svæða rafeindaþéttleika.',
      },
      {
        id: 'c',
        text: 'sp³',
        correct: false,
        explanation: 'sp³ krefst 4 svæða rafeindaþéttleika.',
      },
      {
        id: 'd',
        text: 'Engin svigrúmablöndun',
        correct: false,
        explanation: 'Kolefni notar alltaf svigrúmablöndun í sameindum.',
      },
    ],
    hint: 'Þrítengi telur einnig sem EITT svæði rafeindaþéttleika.',
    conceptExplanation:
      'Í C₂H₂ er þrítengi milli kolefnanna. Hvert C hefur aðeins 2 svæði rafeindaþéttleika (C-H + C≡C) = sp-svigrúmablöndun. Sameindin er línuleg (180°).',
  },
  // σ and π bonds (book ch. 8.3, m68746, Margföld tengi): the molecules of the two questions
  // above, now asked what their bonds are made of. The book's counts: ethene has five σ bonds and
  // one π bond, ethyne three σ and two π.
  {
    id: 13,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C = CH₂',
    question: 'Hve mörg σ-tengi og π-tengi eru í C₂H₄?',
    options: [
      {
        id: 'a',
        text: '5 σ-tengi og 1 π-tengi',
        correct: true,
        explanation:
          'Rétt! Fjögur C–H-tengi og eitt C–C σ-tengi eru fimm σ-tengi, og tvítengið bætir við einu π-tengi.',
      },
      {
        id: 'b',
        text: '6 σ-tengi og 0 π-tengi',
        correct: false,
        explanation:
          'Tvítengi er ekki tvö σ-tengi: það er eitt σ-tengi og eitt π-tengi. Aðeins eitt tengi getur legið eftir ásnum milli atómanna.',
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
          'C–C σ-tengið gleymdist: hvert margfalt tengi á eitt σ-tengi eftir ásnum, auk π-tengjanna.',
      },
    ],
    hint: 'Hvert eintengi er eitt σ-tengi. Tvítengi er eitt σ-tengi og eitt π-tengi.',
    conceptExplanation:
      'Hvert kolefni í eteni er sp²-blandað. sp²-svigrúmin mynda fimm σ-tengi: fjögur C–H og eitt C–C. Óblandaða p-svigrúmið á hvoru kolefni skarast hlið við hlið og myndar eitt π-tengi (Efnafræði 2e, kafli 8, „Margföld tengi“).',
  },
  {
    id: 14,
    type: 'sigma_pi',
    formula: 'C₂H₂',
    name: 'Etýn (asetýlen)',
    lewisStructure: 'H-C≡C-H',
    question: 'Hve mörg σ-tengi og π-tengi eru í C₂H₂?',
    options: [
      {
        id: 'a',
        text: '3 σ-tengi og 2 π-tengi',
        correct: true,
        explanation:
          'Rétt! Tvö C–H-tengi og eitt C–C σ-tengi, og þrítengið bætir við tveimur π-tengjum.',
      },
      {
        id: 'b',
        text: '2 σ-tengi og 3 π-tengi',
        correct: false,
        explanation:
          'Þrítengi er ekki þrjú π-tengi: eitt þeirra er σ-tengi eftir ásnum, hin tvö eru π-tengi.',
      },
      {
        id: 'c',
        text: '5 σ-tengi og 0 π-tengi',
        correct: false,
        explanation:
          'Aðeins eitt tengi milli tveggja atóma getur verið σ-tengi. Hin tvö í þrítenginu eru π-tengi.',
      },
      {
        id: 'd',
        text: '3 σ-tengi og 1 π-tengi',
        correct: false,
        explanation:
          'Það á við um tvítengi. sp-blandað kolefni á tvö óblönduð p-svigrúm, sem mynda tvö π-tengi.',
      },
    ],
    hint: 'Þrítengi er eitt σ-tengi og tvö π-tengi.',
    conceptExplanation:
      'Hvert kolefni í etýni er sp-blandað. sp-svigrúmin mynda þrjú σ-tengi: tvö C–H og eitt C–C. Tvö óblönduð p-svigrúm á hvoru kolefni skarast hlið við hlið og mynda tvö π-tengi, svo þrítengið er eitt σ-tengi og tvö π-tengi (Efnafræði 2e, kafli 8, „Margföld tengi“).',
  },
  {
    id: 15,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C = CH₂',
    question: 'Hvernig myndast π-tengið í C₂H₄?',
    options: [
      {
        id: 'a',
        text: 'Óblönduð p-svigrúm skarast hlið við hlið, fyrir ofan og neðan tengiásinn',
        correct: true,
        explanation:
          'Rétt! p-svigrúmið sem tók ekki þátt í svigrúmablönduninni er hornrétt á plan sp²-svigrúmanna, og tvö slík skarast hlið við hlið.',
      },
      {
        id: 'b',
        text: 'sp²-svigrúm skarast enda á enda eftir tengiásnum',
        correct: false,
        explanation: 'Þannig myndast C–C σ-tengið. π-tengið liggur utan ássins.',
      },
      {
        id: 'c',
        text: 'sp²-svigrúm kolefnis skarast við s-svigrúm vetnis',
        correct: false,
        explanation: 'Þannig myndast C–H σ-tengin.',
      },
      {
        id: 'd',
        text: '2s-svigrúm kolefnanna skarast',
        correct: false,
        explanation:
          '2s-svigrúmið er hluti af sp²-svigrúmunum eftir svigrúmablöndun og myndar ekki tengi eitt og sér.',
      },
    ],
    hint: 'Svigrúmablöndun til sp² notar s-svigrúmið og tvö p-svigrúm. Hvaða svigrúm er þá eftir?',
    conceptExplanation:
      'σ-tengi liggur eftir ásnum milli atómanna og myndast við skörun enda á enda. π-tengi myndast við hliðarskörun óblandaðra p-svigrúma og hefur tvær blöðkur, fyrir ofan og neðan plan σ-tengjanna (Efnafræði 2e, kafli 8, „Margföld tengi“).',
  },
  {
    id: 16,
    type: 'sigma_pi',
    formula: 'C₂H₄',
    name: 'Eten (etýlen)',
    lewisStructure: 'H₂C = CH₂',
    question: 'Atómin geta auðveldlega snúist um C–C eintengi en ekki um C=C tvítengi. Af hverju?',
    options: [
      {
        id: 'a',
        text: 'Snúningur myndi slíta hliðarskörun p-svigrúmanna og þar með π-tengið',
        correct: true,
        explanation:
          'Rétt! σ-tengi er samhverft um ásinn, svo snúningur breytir ekki skörun þess. π-tengið þarf að p-svigrúmin standi samsíða.',
      },
      {
        id: 'b',
        text: 'Tvítengið er styttra, svo vetnisatómin rekast saman ef þau snúast',
        correct: false,
        explanation:
          'Lengdin ræður ekki. Hugsaðu um hvernig π-tengið liggur miðað við ásinn milli kolefnanna.',
      },
      {
        id: 'c',
        text: 'σ-tengi er ekki til í tvítengi',
        correct: false,
        explanation: 'Tvítengi er einmitt eitt σ-tengi og eitt π-tengi.',
      },
      {
        id: 'd',
        text: 'Stöku rafeindapörin á kolefnunum standa í vegi',
        correct: false,
        explanation: 'Kolefnin í eteni hafa engin stök rafeindapör.',
      },
    ],
    hint: 'Hugsaðu um hvernig hvort tengið liggur miðað við ásinn milli kolefnanna.',
    conceptExplanation:
      'Skörun enda á enda er ekki háð stefnu svigrúmanna, svo snúningur um σ-tengi er auðveldur. Snúningur um tvítengi myndi minnka skörun π-svigrúmanna og í raun rjúfa π-tengið. Þess vegna er etensameindin flöt og öll sex atómin í einu plani (Efnafræði 2e, kafli 8, „Margföld tengi“).',
  },
  // Dipole moment questions
  {
    id: 11,
    type: 'dipole',
    formula: 'CCl₄',
    name: 'Kolefnistetraklóríð',
    question:
      'CCl₄ hefur fjögur C-Cl tengi sem eru öll skautuð. Af hverju er CCl₄ þá ÓSKAUTUÐ sameind?',
    options: [
      {
        id: 'a',
        text: 'C-Cl tengi eru í raun óskautuð',
        correct: false,
        explanation: 'C-Cl tengi ERU skautuð (Cl er rafneikvæðara).',
      },
      {
        id: 'b',
        text: 'Ferflötungslögun er samhverf — tvískautsvægi jafnast út',
        correct: true,
        explanation:
          'Rétt! Fjögur jafn skautuð tengi í ferflötungi draga í jafnar áttir → nettó tvískautsvægi = 0.',
      },
      {
        id: 'c',
        text: 'Klór er ekki nægilega rafneikvætt',
        correct: false,
        explanation: 'Klór er mjög rafneikvætt.',
      },
      {
        id: 'd',
        text: 'Kolefni er óleiðandi',
        correct: false,
        explanation: 'Leiðni hefur ekkert með skautun að gera.',
      },
    ],
    hint: 'Hugsaðu um ferflötunginn — ef þú dregur í allar 4 áttir jafnt...',
    conceptExplanation:
      'Þetta er klassískt dæmi um SAMHVERFU. Þó hvert C-Cl tengi sé skautað, þá eru þau SAMHVERF dreifð í rúminu (ferflötungur). Kraftarnir jafnast út → ekkert nettó tvískautsvægi.',
  },
  {
    id: 12,
    type: 'dipole',
    formula: 'NF₃ vs. NH₃',
    name: 'Samanburður',
    question: 'Bæði NF₃ og NH₃ eru þríhyrningslaga pýramídar. Hvor er MEIRA skautuð?',
    options: [
      {
        id: 'a',
        text: 'NF₃ er meira skautuð vegna F',
        correct: false,
        explanation: 'F er rafneikvæðara, en það er ekki allt...',
      },
      {
        id: 'b',
        text: 'NH₃ er meira skautuð',
        correct: true,
        explanation:
          'Rétt! Í NH₃ benda staka parið og N-H tvískautsvægin í SÖMU átt. Í NF₃ benda þau í GAGNSTÆÐAR áttir.',
      },
      {
        id: 'c',
        text: 'Þær eru jafn skautaðar',
        correct: false,
        explanation: 'Stefna tvískautsvægis skiptir máli.',
      },
      {
        id: 'd',
        text: 'Hvorug er skautuð',
        correct: false,
        explanation: 'Báðar eru skautaðar, en misjafnlega.',
      },
    ],
    hint: 'Hugsaðu um staka parið á N — hvert bendir það? Og hvert benda tengin?',
    conceptExplanation:
      // Brown's convention: a bond dipole points toward the δ− atom. The old text had the N-H
      // dipoles pointing away from N and the lone pair "also up", which cannot both hold
      // (decisions item 69).
      'Tvískautsvægi tengis bendir að rafneikvæðara atóminu (δ−). Í NH₃ er N rafneikvæðara en H, svo N-H tvískautsvægin benda að N, í sömu átt og staka parið á N. Framlögin leggjast saman og sameindin er mjög skautuð. Í NF₃ er F rafneikvæðara en N, svo N-F tvískautsvægin benda frá N að F-atómunum, í gagnstæða átt við staka parið. Framlögin jafnast því að hluta út og NF₃ er aðeins lítillega skautuð.',
  },
];

// The polarity card's worked examples. Three of the four are molecules the
// polarity questions ask about, so the one on screen is held back until the
// question is answered — otherwise the card below it gives the answer.
const POLARITY_EXAMPLES: { formula: string; text: string }[] = [
  { formula: 'CO₂', text: 'CO₂ (línuleg) → óskautuð' },
  { formula: 'H₂O', text: 'H₂O (beygð) → skautuð' },
  { formula: 'CCl₄', text: 'CCl₄ (ferflötungur) → óskautuð' },
  { formula: 'CHCl₃', text: 'CHCl₃ (ferflötungur) → skautuð' },
];

const HYBRIDIZATION_CONFIGS: Record<
  number,
  { label: string; orbitals: string; angle: string; shape: string }
> = {
  2: { label: 'sp', orbitals: '1s + 1p', angle: '180°', shape: 'Línuleg' },
  3: { label: 'sp²', orbitals: '1s + 2p', angle: '120°', shape: 'Þríhyrningslaga flatt' },
  4: { label: 'sp³', orbitals: '1s + 3p', angle: '109,5°', shape: 'Ferflötungur' },
  5: {
    label: 'sp³d',
    orbitals: '1s + 3p + 1d',
    angle: '90°/120°',
    shape: 'Þríhyrndur tvípýramídi',
  },
  6: { label: 'sp³d²', orbitals: '1s + 3p + 2d', angle: '90°', shape: 'Áttflötungur' },
};

// Orbital glyphs fed into the mixing, in the order the wide diagram draws them
function inputOrbitals(domains: number): { kind: 's' | 'p' | 'd'; rotate: number }[] {
  const glyphs: { kind: 's' | 'p' | 'd'; rotate: number }[] = [{ kind: 's', rotate: 0 }];
  const pRotations = [0, 90, 45];
  for (let i = 0; i < Math.min(domains - 1, 3); i++)
    glyphs.push({ kind: 'p', rotate: pRotations[i] });
  const dRotations = [0, 90];
  for (let i = 0; i < Math.max(domains - 4, 0); i++)
    glyphs.push({ kind: 'd', rotate: dRotations[i] });
  return glyphs;
}

// The same diagram laid out top to bottom for phones: the wide one shrinks to
// ~250 px there and its labels fall to 5-9 px.
/** The questions, for the tests to hold the σ/π counts to the book. */
export const LEVEL3_CHALLENGES: readonly Challenge[] = challenges;

function HybridizationDiagramStacked({ domains }: { domains: number }) {
  const c = HYBRIDIZATION_CONFIGS[domains];
  if (!c) return null;
  const glyphs = inputOrbitals(domains);
  const cx = 110;
  const cy = 150;
  const lobeDist = 34;
  const lobeAngles = Array.from({ length: domains }, (_, i) => (i / domains) * 360 - 90);

  return (
    <svg viewBox="0 0 220 244" className="sm:hidden w-full max-w-[320px] mx-auto">
      <text x={cx} y="18" textAnchor="middle" fontSize="12">
        <tspan fill="#7c3aed" fontWeight="bold">
          Svigrúm:
        </tspan>
        <tspan fill="#6b7280"> {c.orbitals}</tspan>
      </text>
      {glyphs.map((g, i) => {
        const x = cx + (i - (glyphs.length - 1) / 2) * 30;
        const isD = g.kind === 'd';
        return (
          <g key={i} transform={`translate(${x},52)`}>
            {g.kind === 's' ? (
              <circle r="12" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="1.5" />
            ) : (
              <ellipse
                rx={isD ? 7 : 8}
                ry={isD ? 14 : 15}
                fill={isD ? '#fbbf24' : '#a78bfa'}
                stroke={isD ? '#d97706' : '#7c3aed'}
                strokeWidth="1"
                transform={`rotate(${g.rotate})`}
              />
            )}
            <text
              y="4"
              textAnchor="middle"
              fill={isD ? '#92400e' : '#7c3aed'}
              fontSize="11"
              fontWeight="bold"
            >
              {g.kind}
            </text>
          </g>
        );
      })}
      <text x={cx} y="86" textAnchor="middle" fill="#374151" fontSize="16">
        ↓
      </text>
      <text x={cx} y="98" textAnchor="middle" fill="#7c3aed" fontSize="12" fontWeight="bold">
        {domains}× {c.label}
      </text>
      <circle cx={cx} cy={cy} r="4" fill="#7c3aed" />
      {lobeAngles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const ex = cx + Math.cos(rad) * lobeDist;
        const ey = cy + Math.sin(rad) * lobeDist;
        return (
          <g key={i}>
            <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#8b5cf6" strokeWidth="2" />
            <ellipse
              cx={ex}
              cy={ey}
              rx="10"
              ry="6"
              fill="#c4b5fd"
              stroke="#7c3aed"
              strokeWidth="1"
              transform={`rotate(${deg},${ex},${ey})`}
            />
          </g>
        );
      })}
      <text x={cx} y="216" textAnchor="middle" fill="#0f766e" fontSize="13" fontWeight="bold">
        {c.shape}
      </text>
      <text x={cx} y="234" textAnchor="middle" fill="#6b7280" fontSize="12">
        {c.angle}
      </text>
    </svg>
  );
}

// Simple SVG hybridization diagram showing orbital mixing
function HybridizationDiagram({ domains }: { domains: number }) {
  const c = HYBRIDIZATION_CONFIGS[domains];
  if (!c) return null;

  // Orbital lobe angles for the result
  const lobeAngles = Array.from({ length: domains }, (_, i) => (i / domains) * 360 - 90);
  const lobeDist = 32;
  const cx = 140,
    cy = 55;

  return (
    <div className="bg-purple-50 rounded-xl p-3 sm:p-4 border border-purple-200">
      <div className="text-sm font-bold text-purple-800 mb-3">Svigrúmablöndun: {c.label}</div>
      <HybridizationDiagramStacked domains={domains} />
      {/* The wide layout, from sm up. Its right-hand shape label is wider than
          the viewBox for the longer names, so it is allowed to spill into the
          box's padding instead of being cut off. */}
      <svg
        viewBox="0 0 280 110"
        className="hidden sm:block w-full max-w-[360px] mx-auto"
        style={{ overflow: 'visible' }}
      >
        {/* Input orbitals */}
        <text x="10" y="20" fill="#7c3aed" fontSize="11" fontWeight="bold">
          Svigrúm:
        </text>
        <text x="10" y="42" fill="#6b7280" fontSize="12">
          {c.orbitals}
        </text>
        {/* s orbital circle */}
        <circle cx="20" cy="65" r="10" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="1.5" />
        <text x="20" y="69" textAnchor="middle" fill="#7c3aed" fontSize="8" fontWeight="bold">
          s
        </text>
        {/* p orbital lobes */}
        {domains >= 2 && (
          <g transform="translate(45,65)">
            <ellipse rx="6" ry="12" fill="#a78bfa" stroke="#7c3aed" strokeWidth="1" />
            <text x="0" y="4" textAnchor="middle" fill="#7c3aed" fontSize="7" fontWeight="bold">
              p
            </text>
          </g>
        )}
        {domains >= 3 && (
          <g transform="translate(62,65)">
            <ellipse
              rx="6"
              ry="12"
              fill="#a78bfa"
              stroke="#7c3aed"
              strokeWidth="1"
              transform="rotate(90)"
            />
            <text x="0" y="4" textAnchor="middle" fill="#7c3aed" fontSize="7" fontWeight="bold">
              p
            </text>
          </g>
        )}
        {domains >= 4 && (
          <g transform="translate(79,65)">
            <ellipse
              rx="6"
              ry="12"
              fill="#a78bfa"
              stroke="#7c3aed"
              strokeWidth="1"
              transform="rotate(45)"
            />
            <text x="0" y="4" textAnchor="middle" fill="#7c3aed" fontSize="7" fontWeight="bold">
              p
            </text>
          </g>
        )}
        {domains >= 5 && (
          <g transform="translate(96,65)">
            <ellipse rx="5" ry="10" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
            <text x="0" y="4" textAnchor="middle" fill="#92400e" fontSize="7" fontWeight="bold">
              d
            </text>
          </g>
        )}
        {domains >= 6 && (
          <g transform="translate(113,65)">
            <ellipse
              rx="5"
              ry="10"
              fill="#fbbf24"
              stroke="#d97706"
              strokeWidth="1"
              transform="rotate(90)"
            />
            <text x="0" y="4" textAnchor="middle" fill="#92400e" fontSize="7" fontWeight="bold">
              d
            </text>
          </g>
        )}

        {/* Arrow */}
        <text x="120" y="42" fill="#374151" fontSize="16">
          →
        </text>

        {/* Result: hybrid orbitals */}
        <text x={cx} y="20" textAnchor="middle" fill="#7c3aed" fontSize="11" fontWeight="bold">
          {domains}× {c.label}
        </text>
        {/* Central dot */}
        <circle cx={cx} cy={cy} r="4" fill="#7c3aed" />
        {/* Hybrid orbital lobes */}
        {lobeAngles.map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const ex = cx + Math.cos(rad) * lobeDist;
          const ey = cy + Math.sin(rad) * lobeDist;
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#8b5cf6" strokeWidth="2" />
              <ellipse
                cx={ex}
                cy={ey}
                rx="8"
                ry="5"
                fill="#c4b5fd"
                stroke="#7c3aed"
                strokeWidth="1"
                transform={`rotate(${deg},${ex},${ey})`}
              />
            </g>
          );
        })}

        {/* Angle + shape label */}
        <text x={cx} y="100" textAnchor="middle" fill="#6b7280" fontSize="10">
          {c.angle} → {c.shape}
        </text>

        {/* Result arrow + label */}
        <text x="230" y="42" fill="#374151" fontSize="16">
          →
        </text>
        <text x="255" y="58" textAnchor="middle" fill="#0f766e" fontSize="12" fontWeight="bold">
          {c.shape}
        </text>
        <text x="255" y="74" textAnchor="middle" fill="#6b7280" fontSize="10">
          {c.angle}
        </text>
      </svg>
    </div>
  );
}

// Every kind of question carries one grey chip: green and red belong to the verdict panel.
const TYPE_LABEL: Record<Challenge['type'], string> = {
  hybridization: 'Svigrúmablöndun',
  polarity: 'Skautun',
  multi_center: 'Mörg miðatóm',
  sigma_pi: 'σ- og π-tengi',
  dipole: 'Tvískautsvægi',
};

// The central atom's count of regions, for the diagram shown with the last verdict of a
// hybridization question.
const DIAGRAM_DOMAINS: Record<string, number> = {
  'CH₄': 4,
  'CO₂': 2,
  'NH₃': 4,
  'SF₆': 6,
};

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** The reason an option carries, without the verdict the panel prints itself. */
function reasonOf(option: { explanation: string }): string {
  return option.explanation.replace(/^Rétt!\s*/, '');
}

export function Level3({ onComplete, onBack }: Level3Props) {
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);

  const challenge = challenges[index];
  const phone = useIsPhone();
  const wide = useIsWide();

  // The data lists the answer at b in half the questions and never at d, so the options are
  // shuffled once per question and hold still while the student answers. Each option's own
  // `correct` flag travels with it.
  const options = useMemo(
    () => shuffleArray(challenges[index].options),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
    [index, round]
  );
  const picked = options.find((option) => option.id === selected);
  const right = options.find((option) => option.correct);
  // The verdict on screen is the last one for this question: what draws or names the answer
  // may now show.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the questions, the result, a new run) starts at the top with the section's
  // name focused. Each new question brings the card's top back and focuses the question.
  useScreenTop(done ? 'done' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const questionRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away and clears the wrong choice: focus returns to the
  // options.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row and pushes Athuga down: keep the hint and the button
  // on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // Each question, on a phone: the section bar, the molecule, the question and Athuga can be
  // more than a small screen holds, so the page moves just far enough to show Athuga with the
  // card above it, or with the question above it when the card is too tall. `useItemTop`
  // alone leaves a card whose top is on screen where it is. A laptop stays put.
  useEffect(() => {
    if (!done) revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
  }, [round, done, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked.correct);
  };
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setSelected(null);
    setShowHint(false);
    setHintAsked(false);
    setRetrying(false);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /**
   * The reason under the verdict. A first wrong try is told what is wrong with the option
   * chosen, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (!right) return '';
    if (run.isRight) return reasonOf(right);
    if (!settled) return picked ? reasonOf(picked) : '';
    return `Rétt svar: ${right.text}\n${reasonOf(right)}`;
  };

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL3_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const badge = (
    <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-warm-100 text-warm-700 phone:px-2 phone:py-0.5 phone:text-xs">
      {TYPE_LABEL[challenge.type]}
    </span>
  );

  // What the last verdict brings: the orbital diagram after a hybridization question, and the
  // idea the question rests on. Both show the answer, so they wait for that verdict. On a
  // laptop they sit under the molecule, beside the verdict; in one column they follow the
  // action row, so Næsta stays with the verdict.
  const diagramDomains =
    challenge.type === 'hybridization' ? DIAGRAM_DOMAINS[challenge.formula] : undefined;
  const afterword = settled && (
    <div className="space-y-4 phone:space-y-3">
      {diagramDomains !== undefined && <HybridizationDiagram domains={diagramDomains} />}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 phone:p-3">
        <div className="font-bold text-blue-900 text-sm mb-1">Hugtakaútskýring</div>
        <p className="text-blue-900 text-sm">{challenge.conceptExplanation}</p>
      </div>
    </div>
  );

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule | the question, the options, the
            verdict and the action row, so the row is on screen with the molecule. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div>
            {/* The kind of question. On a phone it runs inline, on the molecule's first line. */}
            {!phone && <div className="mb-4">{badge}</div>}

            <div className="bg-white border border-warm-200 rounded-xl p-3 sm:p-4 mb-6 text-center phone:p-2 phone:mb-3">
              {phone ? (
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  {badge}
                  <span className="text-2xl font-bold text-warm-900">{challenge.formula}</span>
                  <span className="text-warm-600">{challenge.name}</span>
                </div>
              ) : (
                <>
                  <div className="text-3xl font-bold text-warm-900">{challenge.formula}</div>
                  <div className="text-warm-600">{challenge.name}</div>
                </>
              )}
              {challenge.lewisStructure && (
                <div className="font-mono text-teal-800 mt-2 whitespace-pre phone:mt-1">
                  {challenge.lewisStructure}
                </div>
              )}
            </div>

            {wide && afterword}
          </div>

          <div>
            <p
              ref={questionRef}
              data-item-start
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-3"
            >
              {challenge.question}
            </p>

            <OptionList
              options={options.map((option) => ({ id: option.id, label: option.text }))}
              label={challenge.question}
              selected={selected}
              onSelect={setSelected}
              disabled={answered}
              groupRef={optionsRef}
              className="mb-4 phone:mb-3"
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hint}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={selected !== null}
                checkRef={checkRef}
                secondary={
                  showHint ? undefined : (
                    <HintButton
                      onClick={() => {
                        setShowHint(true);
                        setHintAsked(true);
                      }}
                    />
                  )
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: false,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
              </div>
            )}

            {answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}

            {!wide && afterword && <div className="mt-4 phone:mt-3">{afterword}</div>}
          </div>
        </div>

        {/* Reference tables: on a phone each starts closed behind its own heading (design P9). */}
        <div className="mt-6 grid md:grid-cols-2 gap-4 phone:mt-3 phone:gap-3">
          <PhoneDisclosure
            summary="🧬 Tafla um svigrúmablöndun"
            className="bg-white rounded-xl p-4 shadow-sm phone:p-3"
            buttonClassName="text-warm-700"
          >
            <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">
              🧬 Tafla um svigrúmablöndun
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-warm-50">
                  <th className="p-2 text-left">Svæði</th>
                  <th className="p-2 text-left">Svigrúmablöndun</th>
                  <th className="p-2 text-left">Lögun</th>
                </tr>
              </thead>
              <tbody>
                {[2, 3, 4, 5, 6].map((domains) => (
                  <tr key={domains} className="border-t">
                    <td className="p-2">{domains}</td>
                    <td>{HYBRIDIZATION_CONFIGS[domains].label}</td>
                    <td>{HYBRIDIZATION_CONFIGS[domains].shape}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PhoneDisclosure>

          <PhoneDisclosure
            summary="⚡ Skautun"
            className="bg-white rounded-xl p-4 shadow-sm phone:p-3"
            buttonClassName="text-warm-700"
          >
            <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">⚡ Skautun</h3>
            <div className="space-y-2 text-sm">
              <div className="bg-warm-50 p-2 rounded">
                <strong>Óskautuð:</strong> Samhverf lögun → tvískautsvægi jafnast út
              </div>
              <div className="bg-warm-50 p-2 rounded">
                <strong>Skautuð:</strong> Ósamhverf → nettó tvískautsvægi ≠ 0
              </div>
              <div className="text-warm-600 mt-2">
                <strong>Dæmi:</strong>
                {/* The molecule on screen is held back until its question is settled:
                    otherwise the card below it gives the answer. */}
                {POLARITY_EXAMPLES.filter(
                  (example) => settled || example.formula !== challenge.formula
                ).map((example) => (
                  <div key={example.formula}>{example.text}</div>
                ))}
              </div>
            </div>
          </PhoneDisclosure>
        </div>
      </div>
    </div>
  );
}
