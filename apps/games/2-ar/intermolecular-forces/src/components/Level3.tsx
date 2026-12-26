import { useEffect, useMemo, useRef, useState } from 'react';

import {
  choiceReason,
  FeedbackPanel,
  HintButton,
  OptionList,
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
      'Etanól (CH₃CH₂OH) og dímetýleter (CH₃OCH₃) hafa bæði sömu sameindaformúlu: C₂H₆O og sama mólmassa (46 g/mól).',
    question: 'Af hverju hefur etanól MIKLU hærra suðumark (78°C) en dímetýleter (−24°C)?',
    compounds: [
      { formula: 'CH₃CH₂OH', name: 'Etanól', info: 'Suðumark: 78°C' },
      { formula: 'CH₃OCH₃', name: 'Dímetýleter', info: 'Suðumark: −24°C' },
    ],
    options: [
      { id: 'a', text: 'Etanól er þyngra', correct: false, explanation: 'Þau hafa sama mólmassa.' },
      {
        id: 'b',
        text: 'Etanól hefur O-H hóp sem myndar vetnistengi',
        correct: true,
        explanation:
          'O-H í etanóli getur gefið OG tekið við vetnistengjum. Dímetýleter (C-O-C) getur aðeins tekið við H-tengi, ekki gefið.',
      },
      {
        id: 'c',
        text: 'Dímetýleter er ólínuleg sameind',
        correct: false,
        explanation: 'Etanól er líka ólínuleg sameind, svo þetta greinir efnin ekki að.',
      },
      {
        id: 'd',
        text: 'Etanól hefur stærri London-krafta',
        correct: false,
        explanation: 'London-kraftar eru svipaðir þar sem mólmassi er sá sami.',
      },
    ],
    hint: 'Hvaða sameind getur myndað vetnistengi SEM GJAFI? (gefur H)',
    conceptNote:
      'Vetnistengi krefst bæði GJAFA (H bundið við F/O/N) og ÞEGA (F/O/N með stök pör). Etanól getur verið hvort tveggja, dímetýleter er aðeins þegi.',
  },
  {
    id: 2,
    type: 'anomaly',
    title: 'Óeðlilegir eiginleikar vatns',
    scenario:
      'Vatn (H₂O, M=18 g/mól) hefur suðumark 100°C. Vetnissúlfíð (H₂S, M=34 g/mól) hefur suðumark −60°C.',
    question:
      'Þrátt fyrir að H₂S sé nær tvöfalt þyngri, hefur vatn MIKLU hærra suðumark. Af hverju?',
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
          'Vetnistengi myndast aðeins þegar H er bundið við F, O eða N. S er ekki nógu rafneikvætt, svo milli H₂S-sameinda eru aðeins tvískauts-tvískauts kraftar og London-kraftar, sem eru mun veikari en vetnistengin í vatni.',
      },
      {
        id: 'c',
        text: 'Vatn er minna í rúmmáli',
        correct: false,
        explanation: 'Rúmmál hefur ekki bein áhrif á suðumark.',
      },
      {
        id: 'd',
        text: 'H₂S brotnar niður við upphitun',
        correct: false,
        explanation: 'Þetta hefur ekki áhrif á suðumark.',
      },
    ],
    hint: 'Hvaða atóm þarf H að vera bundið við til að vetnistengi myndist?',
    conceptNote:
      'Vetnistengi myndast aðeins þegar H er bundið við F, O eða N, sem eru mjög rafneikvæð. H bundið við S, Cl eða P myndar ekki vetnistengi; þar eru aðeins tvískauts-tvískauts kraftar og London-kraftar.',
  },
  {
    id: 3,
    type: 'real_world',
    title: 'Af hverju er vatn seigt?',
    scenario: 'Við hellum vatni á pönnu og það rennur hægar en t.d. aseton eða bensín.',
    question: 'Af hverju er seigja vatns meiri en flestra lífrænna leysa?',
    options: [
      {
        id: 'a',
        text: 'Vatn er þyngra',
        correct: false,
        explanation:
          'Vatnssameind er í raun léttari en sameindir lífrænna leysa: 18 g/mól á móti 58 g/mól í asetoni.',
      },
      {
        id: 'b',
        text: 'Vatn hefur 3D net af vetnistengjum',
        correct: true,
        explanation: 'Hver vatnssameind getur myndað allt að 4 H-tengi og þetta net veldur seigju.',
      },
      {
        id: 'c',
        text: 'Vatn er ólitað',
        correct: false,
        explanation: 'Litur hefur engin áhrif á seigju.',
      },
      {
        id: 'd',
        text: 'Vatn inniheldur uppleyst efni',
        correct: false,
        explanation: 'Hreint vatn er einnig seigra en margir lífrænir leysar.',
      },
    ],
    hint: 'Hver vatnssameind getur myndað allt að 4 vetnistengi samtímis.',
    conceptNote:
      'Vatnssameindir mynda þrívítt net af vetnistengjum. Þetta net þarf að „brjóta" til að sameindir geti runnið framhjá hvor annarri, sem eykur seigju.',
  },
  {
    id: 4,
    type: 'multi_factor',
    title: 'n-Oktan eða 2,2,3,3-tetrametýlbútan',
    scenario:
      'Báðar sameindir hafa formúlu C₈H₁₈ og mólmassa 114 g/mól. n-Oktan er löng keðja, 2,2,3,3-tetrametýlbútan er „kúlulaga".',
    question: 'Hvor hefur hærra suðumark?',
    compounds: [
      { formula: 'n-Oktan', name: 'Löng keðja', info: 'Suðumark: 126°C' },
      { formula: '2,2,3,3-TMB', name: 'Kúlulaga', info: 'Suðumark: 106°C' },
    ],
    options: [
      {
        id: 'a',
        text: 'n-Oktan (löng keðja) — meira yfirborðsflatarmál',
        correct: true,
        explanation:
          'Lengri keðjur hafa meira yfirborðsflatarmál → sterkari London-kraftar → hærra suðumark.',
      },
      {
        id: 'b',
        text: '2,2,3,3-TMB (kúlulaga) — þéttari sameind',
        correct: false,
        explanation: 'Þéttari lögun þýðir minna yfirborð → veikari London-kraftar.',
      },
      {
        id: 'c',
        text: 'Sama suðumark — sami mólmassi',
        correct: false,
        explanation: 'Lögun hefur einnig áhrif, ekki bara mólmassi.',
      },
      {
        id: 'd',
        text: 'Fer eftir hitastigi',
        correct: false,
        explanation: 'Suðumark er skilgreindur eiginleiki við ákveðinn þrýsting.',
      },
    ],
    hint: 'Hugsaðu um hversu mikið sameindin getur „snert" nágrannasameindir.',
    conceptNote:
      'London-kraftar aukast með yfirborðsflatarmáli sameindarinnar. Löng, sveigjanleg keðja hefur meira yfirborð en kompakt „kúla" með sama mólmassa.',
  },
  {
    id: 5,
    type: 'real_world',
    title: 'Af hverju loðir gekkó við veggi?',
    scenario: 'Gekkóar geta gengið upp glugga og hangið á lofti án límefna eða sogbolla.',
    question: 'Hvaða millisameindakraftar gera þeim kleift að loða við fleti?',
    options: [
      {
        id: 'a',
        text: 'Vetnistengi við glerið',
        correct: false,
        explanation: 'Gekkóar loða líka við fleti sem geta ekki myndað vetnistengi.',
      },
      {
        id: 'b',
        text: 'London-dreifikraftar — milljónir smárra hára',
        correct: true,
        explanation:
          'Fætur þeirra hafa milljónir smárra hára (setae) sem auka yfirborðsflatarmál. Samanlagðir London-kraftar eru nógu sterkir.',
      },
      {
        id: 'c',
        text: 'Segulkraftar',
        correct: false,
        explanation:
          'Hvorki fætur gekkóa né gler eru segulmögnuð. Millisameindakraftar eru rafstöðukraftar, ekki segulkraftar.',
      },
      {
        id: 'd',
        text: 'Þeir framleiða lím',
        correct: false,
        explanation: 'Gekkóar nota ekki lím — krafturinn er hrein eðlisfræði.',
      },
    ],
    hint: 'Gekkófætur hafa milljónir smárra hára. Hvað gerist þegar yfirborðsflatarmál eykst?',
    conceptNote:
      'Þetta er dæmigert um hvernig margir veikir kraftar geta orðið sterkir saman. Hvert hár gefur smá London-kraft, en milljónir þeirra gefa nægan kraft til að halda gekkóinum. London-kraftar eru rafstöðukraftar eins og allir millisameindakraftar: aðdráttur milli tímabundinna tvískauta.',
  },
  {
    id: 6,
    type: 'comparison',
    title: 'Ediksýra eða asetaldehýð',
    scenario:
      'Ediksýra (CH₃COOH, M=60) hefur suðumark 118°C. Asetaldehýð (CH₃CHO, M=44) hefur suðumark 20°C.',
    question: 'Bæði efni eru skautuð. Af hverju er munurinn svona mikill?',
    options: [
      {
        id: 'a',
        text: 'Ediksýra hefur O-H hóp sem myndar vetnistengi',
        correct: true,
        explanation:
          'Karboxýlsýrur (-COOH) mynda sterk vetnistengi. Aldehýð (-CHO) hefur ekkert H á O.',
      },
      {
        id: 'b',
        text: 'Ediksýra er stærri sameind',
        correct: false,
        explanation:
          'Stærðarmunurinn er lítill (60 á móti 44 g/mól) og skýrir ekki nærri 100 °C mun á suðumarki.',
      },
      { id: 'c', text: 'Aldehýð brotnar niður', correct: false, explanation: 'Þetta á ekki við.' },
      {
        id: 'd',
        text: 'Ediksýra er sýra',
        correct: false,
        explanation: 'Sýrustig hefur ekki bein áhrif á suðumark.',
      },
    ],
    hint: 'Skoðaðu formúlurnar: -COOH og -CHO. Hvor hefur H bundið við O?',
    conceptNote:
      'Karboxýlsýrur (-COOH) mynda vetnistengi vegna O-H hópsins. Aldehýð (-CHO) er skautað en getur aðeins tekið við H-tengi, ekki gefið.',
  },
  {
    id: 7,
    type: 'anomaly',
    title: 'Ís flýtur á vatni',
    scenario: 'Flest föst efni sökkva í vökvaforminu, en ís flýtur á vatni.',
    question: 'Af hverju er ís léttari (minni eðlismassi) en fljótandi vatn?',
    options: [
      {
        id: 'a',
        text: 'Vatnssameindir þenjast út við frystingu',
        correct: false,
        explanation: 'Þetta lýsir fyrirbærinu en útskýrir ekki ástæðuna.',
      },
      {
        id: 'b',
        text: 'Vetnistengjanetið í ís er opnara og minna þétt',
        correct: true,
        explanation:
          'Í ís myndar hver sameind 4 H-tengi í föstu sexhyrningamynstri. Þetta skapar „eyður" og minnkar eðlismassa.',
      },
      {
        id: 'c',
        text: 'Ís inniheldur loft',
        correct: false,
        explanation: 'Hreinn ís hefur sama eiginleika.',
      },
      {
        id: 'd',
        text: 'Vatn er óvenjulega þungt',
        correct: false,
        explanation: 'Það sem skiptir máli er munurinn á eðlismassa vökva og fasts efnis.',
      },
    ],
    hint: 'Hugsaðu um hvernig H-tengi raðast í kristalnum og hvernig í vökvanum.',
    conceptNote:
      'Í ískristalnum er hver vatnssameind í föstu mynstri með 4 H-tengi, sem skapar opna formgerð. Í vökva er formgerðin breytilegri og þéttari.',
  },
  {
    id: 8,
    type: 'multi_factor',
    title: 'Hvaða vökvi er seigastur?',
    scenario:
      'Við höfum þrjá vökva: vatn (H₂O), jurtaolíu (langkeðju þríglýseríð), og bensín (blanda af C₅-C₁₂ alkönum).',
    question: 'Hver er seigastur?',
    options: [
      {
        id: 'a',
        text: 'Vatn — vetnistengi',
        correct: false,
        explanation:
          'Vetnistengin gera vatn seigara en marga vökva, en sameindir þess eru mjög litlar.',
      },
      {
        id: 'b',
        text: 'Jurtaolía — mjög langar keðjur með miklu yfirborði',
        correct: true,
        explanation:
          'Jurtaolíur hafa risastórar sameindir (600-900 g/mól) með langar feitukeðjur → gríðarlega sterkir London-kraftar.',
      },
      {
        id: 'c',
        text: 'Bensín — margar mismunandi sameindir',
        correct: false,
        explanation: 'Bensín hefur litlar sameindir og er í raun mjög þunnt.',
      },
      {
        id: 'd',
        text: 'Öll jafnseig',
        correct: false,
        explanation: 'Seigja er mjög mismunandi milli þessara vökva.',
      },
    ],
    hint: 'Hugsaðu um stærð sameindanna. Jurtaolíur hafa mólmassa 600-900 g/mól.',
    conceptNote:
      'Þó vetnistengi séu sterk, geta risastórar sameindir með mikið yfirborð haft svo sterka London-krafta að þeir vinna yfir H-tengi lítilla sameinda.',
  },
  {
    id: 9,
    type: 'real_world',
    title: 'Af hverju er sápubóla kúlulaga?',
    scenario: 'Sápubólur eru alltaf kúlulaga, og vatn hefur háa yfirborðsspennu.',
    question: 'Hvað veldur yfirborðsspennu vatns?',
    options: [
      {
        id: 'a',
        text: 'Vatnssameindir á yfirborðinu eru dregnar inn á við af H-tengjum',
        correct: true,
        explanation:
          'Sameindir á yfirborðinu hafa færri nágranna til að mynda H-tengi við → þær eru dregnar inn á við. Þetta skapar „húð" sem vill lágmarka flatarmál = kúla.',
      },
      {
        id: 'b',
        text: 'Loftþrýstingur',
        correct: false,
        explanation: 'Loftþrýstingur hefur ekki bein áhrif á yfirborðsspennu.',
      },
      {
        id: 'c',
        text: 'Vatn er þungt',
        correct: false,
        explanation: 'Þyngd hefur ekki áhrif á yfirborðsspennu.',
      },
      {
        id: 'd',
        text: 'Sápan límir vatnssameindirnar saman',
        correct: false,
        explanation:
          'Sápa myndar ekki tengi milli vatnssameinda; hún minnkar raunar yfirborðsspennu vatns.',
      },
    ],
    hint: 'Sameindir á yfirborðinu hafa færri nágranna til að mynda H-tengi við...',
    conceptNote:
      'Yfirborðsspenna stafar af ójöfnum krafti á yfirborðssameindir. Þær hafa færri H-tengja nágranna og eru dregnar inn á við → yfirborðið vill lágmarka flatarmál.',
  },
  {
    id: 10,
    type: 'comparison',
    title: 'HF eða H₂O',
    scenario: 'HF (M=20) hefur suðumark 20°C. H₂O (M=18) hefur suðumark 100°C.',
    question: 'Flúor er rafneikvæðara en súrefni, en vatn hefur mun hærra suðumark. Af hverju?',
    options: [
      {
        id: 'a',
        text: 'HF getur aðeins myndað 2 H-tengi, vatn getur myndað 4',
        correct: true,
        explanation:
          'HF hefur aðeins eitt H og eitt F → hámark 2 H-tengi. H₂O hefur 2 H og 2 stök pör → allt að 4 H-tengi.',
      },
      {
        id: 'b',
        text: 'Vatn er þyngra',
        correct: false,
        explanation: 'Vatn er í raun léttara (18 á móti 20 g/mól).',
      },
      {
        id: 'c',
        text: 'HF er eitrað',
        correct: false,
        explanation: 'Eiturhrif hafa ekki áhrif á suðumark.',
      },
      {
        id: 'd',
        text: 'Flúor er gas við stofuhita',
        correct: false,
        explanation: 'Þetta útskýrir ekki af hverju HF er einnig gas.',
      },
    ],
    hint: 'Teldu: Hversu mörg H-tengi getur hver sameind myndað?',
    conceptNote:
      'Styrkur H-tengja skiptir máli, en FJÖLDI þeirra skiptir líka máli. Vatn getur myndað tvöfalt fleiri H-tengi en HF (4 á móti 2) og þetta vinnur yfir að hvert HF-tengi sé sterkara.',
  },
];

/** The section's name: on its menu card and in its bar. */
export const LEVEL3_TITLE = 'Stig 3: Flókin greining';

/** The kind of question, said in a grey chip: green and red belong to the verdict. */
const TYPE_LABEL: Record<Challenge['type'], string> = {
  comparison: 'Samanburður',
  real_world: 'Raunheimur',
  anomaly: 'Óvenjulegur eiginleiki',
  multi_factor: 'Margir þættir',
};

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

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
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = challenges[index];

  // The data lists the answer first or second in every question, so the options are shuffled
  // once per question and hold still while the student answers. Each option's own `correct`
  // flag travels with it.
  const options = useMemo(
    () => shuffleArray(challenges[index].options),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run shuffles again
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
  const afterword = settled && (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 phone:p-3">
      <div className="font-bold text-blue-900 text-sm mb-1">Dýpri skilningur</div>
      <p className="text-blue-900 text-sm">{challenge.conceptNote}</p>
    </div>
  );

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
                    <div className="text-teal-800 text-sm mt-1 phone:mt-0">{compound.info}</div>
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
