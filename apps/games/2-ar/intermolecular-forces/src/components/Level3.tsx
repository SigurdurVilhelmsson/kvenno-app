import { useEffect, useRef } from 'react';

import {
  choiceReason,
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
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

interface Challenge {
  id: number;
  type: 'comparison' | 'real_world' | 'anomaly' | 'multi_factor';
  title: string;
  scenario: string;
  question: string;
  compounds?: { formula: string; name: string; info: string }[];
  /**
   * Each option carries its own reason. A wrong option's reason says what is wrong with it
   * and no more: it is the whole of a first wrong verdict, and the answer is kept back for
   * the second try. A right option's reason says why it holds, without the verdict's word.
   */
  options: { id: string; text: string; correct: boolean; explanation: string }[];
  hint: string;
  conceptNote: string;
}

export const challenges: Challenge[] = [
  {
    id: 1,
    type: 'comparison',
    title: 'Etanól eða dímetýleter',
    scenario:
      'Etanól (CH₃CH₂OH) og dímetýleter (CH₃OCH₃) hafa sömu sameindaformúlu, C₂H₆O, og því sama mólmassa: 46 g/mól.',
    question: 'Af hverju hefur etanól miklu hærra suðumark en dímetýleter?',
    compounds: [
      { formula: 'CH₃CH₂OH', name: 'Etanól', info: 'Suðumark: 78,4 °C' },
      { formula: 'CH₃OCH₃', name: 'Dímetýleter', info: 'Suðumark: −24,8 °C' },
    ],
    options: [
      { id: 'a', text: 'Etanól er þyngra', correct: false, explanation: 'Þau hafa sama mólmassa.' },
      {
        id: 'b',
        text: 'Etanól hefur OH-hóp sem myndar vetnistengi',
        correct: true,
        explanation:
          'Í etanóli er H bundið við O og vetnistengi myndast á milli sameindanna. Í dímetýleter eru öll H-atómin bundin við C, svo að engin vetnistengi myndast á milli sameindanna.',
      },
      {
        id: 'c',
        text: 'Dímetýleter er ólínuleg sameind',
        correct: false,
        explanation: 'Etanól er líka ólínuleg sameind, svo þetta greinir efnin ekki að.',
      },
      {
        id: 'd',
        text: 'Etanól hefur sterkari London-krafta',
        correct: false,
        explanation:
          'London-kraftarnir eru svipaðir, því að sameindirnar hafa jafnmargar rafeindir.',
      },
    ],
    hint: 'Við hvaða atóm er H bundið í hvorri sameind?',
    conceptNote:
      'Í vetnistengi þarf tvennt: H sem er bundið við N, O eða F í einni sameind og ótengt rafeindapar á N, O eða F í annarri. Etanól hefur hvort tveggja. Dímetýleter hefur aðeins ótengdu rafeindapörin.',
  },
  {
    id: 2,
    type: 'anomaly',
    title: 'Óvenjulegt suðumark vatns',
    scenario:
      'Vatn (H₂O) hefur mólmassann 18 g/mól og suðumarkið 100 °C. Dívetnissúlfíð (H₂S) hefur mólmassann 34 g/mól og suðumarkið −60 °C.',
    question: 'H₂S er nær tvöfalt þyngri sameind. Af hverju hefur vatn samt miklu hærra suðumark?',
    options: [
      {
        id: 'a',
        text: 'Vatn er skautaðra en H₂S',
        correct: false,
        explanation: 'Vatn er skautaðra, en það eitt skýrir ekki 160 °C mun.',
      },
      {
        id: 'b',
        text: 'Vatn myndar vetnistengi en H₂S ekki',
        correct: true,
        explanation:
          'Vetnistengi myndast aðeins þar sem H er bundið við N, O eða F. S er ekki nógu rafneikvætt. Á milli H₂S-sameinda verka því aðeins London-kraftar og tvískauts-tvískauts kraftar, sem eru mun veikari en vetnistengin í vatni.',
      },
      {
        id: 'c',
        text: 'Vatnssameindin er minni',
        correct: false,
        explanation:
          'Minni sameind hefur veikari London-krafta. Það eitt myndi gefa vatni lægra suðumark.',
      },
      {
        id: 'd',
        text: 'H₂S brotnar niður við upphitun',
        correct: false,
        explanation:
          'Við suðu slitna sameindirnar hver frá annarri en brotna ekki. Suðumarkið fer eftir kröftunum á milli þeirra.',
      },
    ],
    hint: 'Hvaða atóm þarf H að vera bundið við til að vetnistengi myndist?',
    conceptNote:
      'N, O og F eru lítil og mjög rafneikvæð atóm. H sem er bundið við þau fær sterka jákvæða hlutahleðslu. H sem er bundið við S, Cl eða P myndar ekki vetnistengi.',
  },
  {
    id: 3,
    type: 'real_world',
    title: 'Af hverju er vatn seigt?',
    scenario:
      'Vatn rennur hægar en asetón og bensín. Það er seigara: viðnám þess gegn því að renna er meira.',
    question: 'Af hverju er vatn seigara en margir lífrænir leysar?',
    options: [
      {
        id: 'a',
        text: 'Vatnssameindin er þyngri',
        correct: false,
        explanation:
          'Vatnssameindin er léttari en sameindir lífrænna leysa: 18 g/mól á móti 58 g/mól í asetóni.',
      },
      {
        id: 'b',
        text: 'Vetnistengi halda vatnssameindunum saman í neti',
        correct: true,
        explanation:
          'Hver vatnssameind getur tekið þátt í allt að fjórum vetnistengjum. Þau slitna og myndast aftur þegar vatnið rennur og það hægir á því.',
      },
      {
        id: 'c',
        text: 'Vatn er litlaust',
        correct: false,
        explanation: 'Litur hefur engin áhrif á seigju.',
      },
      {
        id: 'd',
        text: 'Í vatni eru leyst efni',
        correct: false,
        explanation: 'Hreint vatn er líka seigara en margir lífrænir leysar.',
      },
    ],
    hint: 'Hvaða kraftar verka á milli vatnssameinda en ekki á milli asetónsameinda?',
    conceptNote:
      'Því sterkari sem kraftarnir á milli sameinda eru, því erfiðara eiga þær með að hreyfast hver fram hjá annarri og því meiri er seigjan.',
  },
  {
    id: 4,
    type: 'multi_factor',
    title: 'Löng keðja eða kúla',
    scenario:
      'n-Oktan og 2,2,3,3-tetrametýlbútan hafa bæði formúluna C₈H₁₈ og mólmassann 114 g/mól. n-Oktan er löng keðja en 2,2,3,3-tetrametýlbútan er nær því að vera kúlulaga.',
    question: 'Hvort efnið hefur hærra suðumark?',
    options: [
      {
        id: 'a',
        text: 'n-Oktan, því að sameindirnar snertast á stærri fleti',
        correct: true,
        explanation:
          'Langar keðjur leggjast hver að annarri og snertiflöturinn er stór. London-kraftarnir verða því sterkari. n-Oktan sýður við 126 °C en hitt efnið við 106 °C.',
      },
      {
        id: 'b',
        text: '2,2,3,3-tetrametýlbútan, því að sameindin er þéttari',
        correct: false,
        explanation: 'Þéttar, kúlulaga sameindir snertast á minni fleti.',
      },
      {
        id: 'c',
        text: 'Suðumarkið er það sama, því að mólmassinn er sá sami',
        correct: false,
        explanation: 'Mólmassinn ræður ekki einn. Lögun sameindarinnar skiptir líka máli.',
      },
      {
        id: 'd',
        text: 'Það fer eftir hitastiginu',
        correct: false,
        explanation:
          'Suðumarkið er sjálft hitastig: það sem efnið sýður við, við tiltekinn þrýsting.',
      },
    ],
    hint: 'Hvor sameindin getur snert nágranna sína á stærri fleti?',
    conceptNote:
      'London-kraftar verka á milli hluta sameinda sem eru nálægt hver öðrum. Löng keðja hefur stærra yfirborð en þétt sameind með sama mólmassa.',
  },
  {
    id: 5,
    type: 'real_world',
    title: 'Af hverju loðir gekkói við veggi?',
    scenario:
      'Gekkóar geta gengið upp glugga og hangið neðan í loftinu án líms eða sogskála. Undir tánum eru hundruð þúsunda örsmárra hára.',
    question: 'Hvaða kraftar halda þeim uppi?',
    options: [
      {
        id: 'a',
        text: 'Vetnistengi við glerið',
        correct: false,
        explanation: 'Gekkóar loða líka við fleti sem geta ekki myndað vetnistengi.',
      },
      {
        id: 'b',
        text: 'London-kraftar á milli háranna og veggjarins',
        correct: true,
        explanation:
          'Hárin gera snertiflötinn mjög stóran. London-kraftarnir á hverjum stað eru veikir en samanlagðir eru þeir nógu sterkir.',
      },
      {
        id: 'c',
        text: 'Segulkraftar',
        correct: false,
        explanation: 'Hvorki fætur gekkóa né gler eru segulmögnuð.',
      },
      {
        id: 'd',
        text: 'Lím sem þeir framleiða',
        correct: false,
        explanation: 'Gekkóar framleiða ekkert lím og skilja ekkert eftir sig á glerinu.',
      },
    ],
    hint: 'Hárin gera snertiflötinn mjög stóran. Hvaða kraftar vaxa með snertifletinum?',
    conceptNote:
      'Margir veikir kraftar geta verið sterkir saman. London-kraftar eru rafstöðukraftar eins og allir millisameindakraftar: aðdráttur á milli tvískauta sem myndast tímabundið.',
  },
  {
    id: 6,
    type: 'comparison',
    title: 'Ediksýra eða asetaldehýð',
    scenario:
      'Ediksýra (CH₃COOH) hefur mólmassann 60 g/mól og suðumarkið 118 °C. Asetaldehýð (CH₃CHO) hefur mólmassann 44 g/mól og suðumarkið 20 °C.',
    question: 'Bæði efnin eru skautuð. Af hverju er munurinn svona mikill?',
    options: [
      {
        id: 'a',
        text: 'Ediksýra hefur OH-hóp sem myndar vetnistengi',
        correct: true,
        explanation:
          'Í hópnum -COOH er H bundið við O og sterk vetnistengi myndast. Í hópnum -CHO er H bundið við C.',
      },
      {
        id: 'b',
        text: 'Ediksýra er stærri sameind',
        correct: false,
        explanation:
          'Stærðarmunurinn er lítill, 60 á móti 44 g/mól, og skýrir ekki nærri 100 °C mun á suðumarki.',
      },
      {
        id: 'c',
        text: 'Asetaldehýð brotnar niður',
        correct: false,
        explanation:
          'Við suðu slitna sameindirnar hver frá annarri en brotna ekki. Suðumarkið fer eftir kröftunum á milli þeirra.',
      },
      {
        id: 'd',
        text: 'Ediksýra er súr',
        correct: false,
        explanation:
          'Sýrur geta haft lágt suðumark. HCl er sterk sýra í vatni en hreint HCl sýður við −85 °C.',
      },
    ],
    hint: 'Skoðaðu hópana -COOH og -CHO. Við hvaða atóm er H bundið í hvorum þeirra?',
    conceptNote:
      'Asetaldehýð er skautað og hefur ótengd rafeindapör á O, en ekkert H sem er bundið við N, O eða F. Á milli sameinda þess myndast því engin vetnistengi.',
  },
  {
    id: 7,
    type: 'anomaly',
    title: 'Ís flýtur á vatni',
    scenario: 'Flest föst efni sökkva í eigin vökva, en ís flýtur á vatni.',
    question: 'Af hverju hefur ís minni eðlismassa en fljótandi vatn?',
    options: [
      {
        id: 'a',
        text: 'Vatnssameindirnar þenjast út þegar vatnið frýs',
        correct: false,
        explanation: 'Sameindirnar sjálfar stækka ekki. Það er bilið á milli þeirra sem breytist.',
      },
      {
        id: 'b',
        text: 'Vetnistengin halda sameindunum í opinni grind',
        correct: true,
        explanation:
          'Í ís tekur hver sameind þátt í fjórum vetnistengjum í reglulegri, sexhyrndri grind. Í grindinni er tómt rými, svo að sömu sameindir taka meira pláss.',
      },
      {
        id: 'c',
        text: 'Loft er í ísnum',
        correct: false,
        explanation: 'Ís án loftbóla flýtur líka.',
      },
      {
        id: 'd',
        text: 'Vatn er óvenjulega þungt',
        correct: false,
        explanation:
          'Sameindirnar eru þær sömu í ís og vatni og jafnþungar. Munurinn er hve þétt þær liggja.',
      },
    ],
    hint: 'Hvernig raðast sameindirnar í kristalnum og hvernig í vökvanum?',
    conceptNote:
      'Þegar ís bráðnar slitnar hluti vetnistengjanna. Þá falla sameindirnar að hluta inn í tóma rýmið og liggja þéttar.',
  },
  {
    id: 8,
    type: 'multi_factor',
    title: 'Hvaða vökvi er seigastur?',
    scenario:
      'Vatn er H₂O. Bensín er blanda af alkönum með 5 til 12 kolefnisatóm. Í jurtaolíu eru sameindirnar með þrjár langar keðjur og mólmassinn er 600 til 900 g/mól.',
    question: 'Hver vökvanna rennur hægast?',
    options: [
      {
        id: 'a',
        text: 'Vatn, því að það myndar vetnistengi',
        correct: false,
        explanation:
          'Vetnistengin gera vatn seigara en marga vökva, en sameindir þess eru mjög litlar.',
      },
      {
        id: 'b',
        text: 'Jurtaolía, því að sameindirnar eru stórar með langar keðjur',
        correct: true,
        explanation:
          'London-kraftar á milli svo stórra sameinda eru mjög sterkir. Löngu keðjurnar flækjast líka hver í annarri.',
      },
      {
        id: 'c',
        text: 'Bensín, því að það er blanda margra efna',
        correct: false,
        explanation: 'Sameindirnar í bensíni eru litlar og það rennur auðveldlega.',
      },
      {
        id: 'd',
        text: 'Þeir eru allir jafnseigir',
        correct: false,
        explanation: 'Þú sérð muninn þegar þú hellir olíu og vatni úr glasi.',
      },
    ],
    hint: 'Berðu saman stærð sameindanna.',
    conceptNote:
      'Vetnistengi eru ekki alltaf sterkust. London-kraftar á milli stórra sameinda geta verið sterkari en vetnistengi á milli lítilla.',
  },
  {
    id: 9,
    type: 'real_world',
    title: 'Af hverju eru vatnsdropar kúlulaga?',
    scenario:
      'Litlir vatnsdropar dragast saman í kúlu. Yfirborð vatnsins hegðar sér eins og strekkt himna. Það kallast yfirborðsspenna og hún er óvenjumikil í vatni.',
    question: 'Hvað veldur yfirborðsspennu vatns?',
    options: [
      {
        id: 'a',
        text: 'Vetnistengi draga sameindirnar á yfirborðinu inn á við',
        correct: true,
        explanation:
          'Sameind á yfirborðinu hefur nágranna til hliðar og fyrir neðan en ekki fyrir ofan. Hún dregst því inn á við og yfirborðið verður eins lítið og það getur orðið. Kúla hefur minnsta yfirborðið.',
      },
      {
        id: 'b',
        text: 'Loftþrýstingurinn þrýstir á yfirborðið',
        correct: false,
        explanation: 'Loftið þrýstir jafnt á alla vökva, en yfirborðsspenna þeirra er mjög ólík.',
      },
      {
        id: 'c',
        text: 'Vatn er þungt',
        correct: false,
        explanation: 'Þyngdin fletur dropann út í stað þess að draga hann saman í kúlu.',
      },
      {
        id: 'd',
        text: 'Leyst efni líma sameindirnar saman',
        correct: false,
        explanation: 'Hreint vatn hefur mikla yfirborðsspennu. Sápa í vatni minnkar hana.',
      },
    ],
    hint: 'Hvar vantar sameind á yfirborðinu nágranna?',
    conceptNote:
      'Því sterkari sem kraftarnir á milli sameindanna eru, því meiri er yfirborðsspennan. Vetnistengin gera hana mikla í vatni.',
  },
  {
    id: 10,
    type: 'comparison',
    title: 'HF eða H₂O',
    scenario:
      'HF hefur mólmassann 20 g/mól og suðumarkið 20 °C. H₂O hefur mólmassann 18 g/mól og suðumarkið 100 °C.',
    question: 'Flúor er rafneikvæðara en súrefni. Af hverju hefur vatn samt mun hærra suðumark?',
    options: [
      {
        id: 'a',
        text: 'Hver vatnssameind getur myndað fleiri vetnistengi',
        correct: true,
        explanation:
          'Vatnssameind hefur tvö H-atóm og tvö ótengd rafeindapör og getur tekið þátt í fjórum vetnistengjum. HF hefur aðeins eitt H-atóm, svo að hver sameind tekur að jafnaði þátt í tveimur.',
      },
      {
        id: 'b',
        text: 'Vatn er þyngra',
        correct: false,
        explanation: 'Vatnssameindin er léttari: 18 á móti 20 g/mól.',
      },
      {
        id: 'c',
        text: 'HF myndar ekki vetnistengi',
        correct: false,
        explanation: 'Í HF er H bundið við F, svo að vetnistengi myndast.',
      },
      {
        id: 'd',
        text: 'Vatn er skautuð sameind en HF ekki',
        correct: false,
        explanation: 'F er miklu rafneikvæðara en H, svo að HF er líka skautuð sameind.',
      },
    ],
    hint: 'Teldu H-atómin sem geta myndað vetnistengi í hvorri sameind.',
    conceptNote:
      'Styrkur hvers vetnistengis skiptir máli en fjöldi þeirra líka. Vetnistengin í HF eru sterkari hvert um sig, en í vatni eru þau tvöfalt fleiri.',
  },
];

/** The section's name: on its menu card and in its bar. */
export const LEVEL3_TITLE = '3. Skýra eiginleika efna';

/** The kind of question, said in a grey chip: green and red belong to the verdict. */
const TYPE_LABEL: Record<Challenge['type'], string> = {
  comparison: 'Samanburður',
  real_world: 'Úr daglegu lífi',
  anomaly: 'Óvenjulegur eiginleiki',
  multi_factor: 'Margir þættir',
};

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level3({ onComplete, onBack }: Level3Props) {
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<string | null>('Level3.selected', null);
  const [showHint, setShowHint] = useKept('Level3.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level3.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level3.retrying', false);
  const [round, setRound] = useKept('Level3.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = challenges[index];

  // The data lists the answer first or second in every question, so the options are shuffled
  // once per question and hold still while the student answers. Each option's own `correct`
  // flag travels with it.
  const options = useKeptMemo(
    'Level3.options',
    () => shuffleArray(challenges[index].options),

    [index, round]
  );
  const picked = options.find((option) => option.id === selected);
  // The verdict on screen is the last one for this question: what names the answer may show.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the questions, the result, a new run) starts at the top with the section's
  // name focused. Each new question brings the card's top back and focuses its title.
  useScreenTop(done ? 'done' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const scenarioRef = useRef<HTMLDivElement>(null);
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
  // options, and the scenario shows again above them when the card fits with Athuga.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [cardRef.current, titleRef.current, questionRef.current],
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

  // Each question, on a phone: the page moves just far enough to show Athuga with the whole
  // card above it when that fits, and else with the card from its title down. When neither
  // fits, the card stays where it is: the scenario is read before the question, so it is
  // never scrolled away to show the button.
  useEffect(() => {
    if (!done) revealSpan(checkRef.current, [cardRef.current, titleRef.current]);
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

  // The idea the question rests on. It names the answer, so it waits for the last verdict.
  // On a laptop it sits under the scenario, beside the verdict; in one column it follows the
  // action row, so Næsta stays with the verdict.
  const afterword = settled && <InfoBox kind="remember">{challenge.conceptNote}</InfoBox>;

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the scenario | the question, the options, the
            verdict and the action row, so the row is on screen with what it is about. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div>
            {/* The kind of question and its title. On a phone the chip runs inline before the
                title, which wraps after it. */}
            <div className="mb-4 phone:mb-2">
              <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-warm-100 text-warm-700 mr-2 phone:px-2 phone:py-0.5 phone:text-xs">
                {TYPE_LABEL[challenge.type]}
              </span>
              <h2
                ref={titleRef}
                data-item-start
                className="text-xl font-bold text-warm-800 mt-3 phone:inline phone:text-lg phone:mt-0"
              >
                {challenge.title}
              </h2>
            </div>

            <div
              ref={scenarioRef}
              className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-2.5 phone:mb-2"
            >
              <p className="text-warm-700 phone:text-sm">{challenge.scenario}</p>
            </div>

            {challenge.compounds && (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 phone:mb-2">
                {challenge.compounds.map((compound) => (
                  <div
                    key={compound.formula}
                    className="border border-warm-200 bg-white px-2 py-3 sm:p-4 phone:py-1.5 rounded-xl text-center min-w-0"
                  >
                    {/* Sized to fit a phone column whole: CH₃CH₂OH must not break mid-formula. */}
                    <div className="text-lg sm:text-xl font-bold text-warm-900">
                      {compound.formula}
                    </div>
                    <div className="text-warm-600 text-sm">{compound.name}</div>
                    <div className="text-teal-800 text-sm mt-1 phone:mt-0 phone:whitespace-nowrap phone:text-xs">
                      {compound.info}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {wide && afterword}
          </div>

          <div>
            <p
              ref={questionRef}
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-2"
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
              className="mb-4 phone:mb-2"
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
                `Rétt!` or `Rangt` itself; under it is the chosen option's own reason, and the
                answer only after a second wrong try. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{
                    isCorrect: run.isRight,
                    explanation: picked ? choiceReason(picked, options, run.showAnswer) : '',
                  }}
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
      </div>
    </div>
  );
}
