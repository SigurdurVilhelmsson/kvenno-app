import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TableFrame,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import { formatDecimal, shuffleArray, useIsWide, useScreenTop } from '@shared/utils';

import {
  ELEMENTS,
  CATEGORY_LABELS,
  getClassification,
  nameInSentence,
  type Element,
  type ElementClassification,
} from '../data/elements';
import { TREND_INFO, TREND_QUESTIONS, type TrendQuestion } from '../data/trends';
import { level2FirstTry, level2Misconception } from '../utils/misconceptions';
import { Choices } from './Choices';
import { PeriodicTable } from './PeriodicTable';
import { TeachingPage } from './TeachingPage';

/** The level's name: on its menu card, its bar and its result. */
const TITLE = '3. Flokkar og lotubundnir eiginleikar';

interface Level2Props {
  onBack: () => void;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
}

type QuestionType = 'classify' | 'order-by-mass' | 'group-property' | 'trend';

export interface Question {
  type: QuestionType;
  text: string;
  options: string[];
  correctOption: string;
  explanation: string;
  /** Elements relevant to highlight on the periodic table */
  highlightSymbols: string[];
  /** A trend question's rule, which is its hint: the teaching page is gone by then. */
  rule?: string;
}

/**
 * Vetni is a málmleysingi at the top left, among the metals, so the rule this level teaches and
 * its hint both say the wrong thing about it. The teaching page names the exception and no
 * question asks about it, as with the pairs `hasMassInversion` draws around.
 */
const CLASSIFY_POOL = ELEMENTS.filter((e) => e.period <= 4 && e.symbol !== 'H');

function pickRandom<T>(arr: T[], n: number): T[] {
  return shuffleArray(arr).slice(0, n);
}

/** Classification questions: metal / nonmetal / metalloid */
function makeClassifyQuestion(el: Element): Question {
  const correct = getClassification(el.category);
  const options: ElementClassification[] = ['málmur', 'málmleysingi', 'hálfmálmur'];
  const categoryLabel = CATEGORY_LABELS[el.category];
  return {
    type: 'classify',
    text: `Er ${nameInSentence(el)} (${el.symbol}) málmur, málmleysingi eða hálfmálmur?`,
    options,
    correctOption: correct,
    // `Tegund`, not `Flokkur`: in this game a flokkur is a column of the
    // table, and the intro defines it as exactly that. Left out where the
    // tegund is the answer itself (a hálfmálmur, a málmleysingi), which would
    // only say it twice.
    explanation:
      categoryLabel.toLowerCase() === correct
        ? `${el.name} er ${correct}.`
        : `${el.name} er ${correct}. Tegund: ${categoryLabel.toLowerCase()}.`,
    highlightSymbols: [el.symbol],
  };
}

/**
 * True where ordering by sætistala and ordering by meðalatómmassi disagree.
 *
 * The intro teaches that mass rises with the atomic number, and inside the
 * period<=4 pool that rule holds everywhere except Ar/K and Co/Ni, where the
 * heavier-numbered element is the lighter one. While the masses were printed on
 * every cell of the table below the question those two pairs were answerable by
 * reading; now that they are masked, an item containing one would be an item the
 * taught rule gets wrong and the student has no way to check. Draw around them
 * and name the exception in the teaching text instead.
 */
function hasMassInversion(elements: Element[]): boolean {
  const byNumber = [...elements].sort((a, b) => a.atomicNumber - b.atomicNumber);
  return byNumber.some((el, i) => i > 0 && byNumber[i - 1].atomicMass > el.atomicMass);
}

/** Order elements by atomic mass */
function makeOrderQuestion(): Question {
  const pool = ELEMENTS.filter((e) => e.period <= 4);

  // Built one element at a time rather than drawn and retried, so the guarantee
  // is structural: a candidate that would invert against anything already
  // chosen is never taken in the first place.
  const elements: Element[] = [];
  for (const candidate of shuffleArray(pool)) {
    if (elements.length === 3) break;
    if (!hasMassInversion([...elements, candidate])) elements.push(candidate);
  }

  elements.sort((a, b) => a.atomicMass - b.atomicMass);
  const correctOrder = elements.map((e) => e.symbol).join(' < ');
  const shuffled = shuffleArray(elements);

  // The three wrong orderings are drawn from all five, not taken as the first
  // three in a fixed list. That list never put the heaviest element first, so
  // whichever element led no option was the heaviest, and half the answer was
  // readable off the options alone.
  const wrongPerms = [
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const options = [
    correctOrder,
    ...pickRandom(wrongPerms, 3).map((perm) => perm.map((i) => elements[i].symbol).join(' < ')),
  ];

  const names = shuffled.map(nameInSentence);
  return {
    type: 'order-by-mass',
    // `raða` governs the dative, which a masculine name does not share with
    // its nominative (brennisteini, kísli); a list after the colon does not
    // need the case.
    text: `Raðaðu þessum frumefnum eftir vaxandi meðalatómmassa: ${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}.`,
    options: shuffleArray(options),
    correctOption: correctOrder,
    explanation: `Rétt röðun: ${elements.map((e) => `${nameInSentence(e)} (${formatDecimal(e.atomicMass, 1)})`).join(' < ')}.`,
    highlightSymbols: elements.map((e) => e.symbol),
  };
}

interface GroupQuestion {
  elements: string[];
  question: string;
  correct: string;
  options: string[];
  explanation: string;
}

/**
 * Group property questions.
 *
 * The group number lives in the explanation, not in the options: it used to
 * be appended to the right answer and to almost none of the wrong ones, so the
 * one option carrying "(flokkur N)" was the answer.
 */
const GROUP_QUESTIONS: GroupQuestion[] = [
  {
    elements: ['Na', 'K', 'Li'],
    question: 'Hvað er sameiginlegt með Na, K og Li?',
    correct: 'Þau eru öll alkalímálmar',
    options: [
      'Þau eru öll alkalímálmar',
      'Þau eru öll eðalgös',
      'Þau eru öll halógen',
      'Þau eru öll hliðarmálmar',
    ],
    explanation: 'Na, K og Li eru öll í flokki 1 (alkalímálmar). Þau hafa eina gildisrafeind.',
  },
  {
    elements: ['F', 'Cl', 'Br'],
    question: 'Hvað er sameiginlegt með F, Cl og Br?',
    correct: 'Þau eru öll halógen',
    options: [
      'Þau eru öll halógen',
      'Þau eru öll alkalímálmar',
      'Þau eru öll málmleysingjar í flokki 16',
      'Þau eru öll eðalgös',
    ],
    explanation: 'F, Cl og Br eru öll halógen (flokkur 17). Þau hafa 7 gildisrafeindir.',
  },
  {
    elements: ['He', 'Ne', 'Ar'],
    question: 'Hvað er sameiginlegt með He, Ne og Ar?',
    correct: 'Þau eru öll eðalgös',
    options: [
      'Þau eru öll eðalgös',
      'Þau eru öll málmleysingjar í flokki 1',
      'Þau eru öll halógen',
      'Þau eru öll málmar',
    ],
    explanation:
      'He, Ne og Ar eru eðalgös (flokkur 18). Þau hafa fullt ysta rafeindahvolf og eru mjög stöðug.',
  },
  {
    elements: ['Be', 'Mg', 'Ca'],
    question: 'Hvað er sameiginlegt með Be, Mg og Ca?',
    correct: 'Þau eru öll jarðalkalímálmar',
    options: [
      'Þau eru öll jarðalkalímálmar',
      'Þau eru öll alkalímálmar',
      'Þau eru öll hálfmálmar',
      'Þau eru öll hliðarmálmar',
    ],
    explanation: 'Be, Mg og Ca eru jarðalkalímálmar (flokkur 2). Þau hafa tvær gildisrafeindir.',
  },
];

function makeGroupQuestion(q: GroupQuestion): Question {
  return {
    type: 'group-property',
    text: q.question,
    options: shuffleArray(q.options),
    correctOption: q.correct,
    explanation: q.explanation,
    highlightSymbols: q.elements,
  };
}

/**
 * A periodic-trend comparison.
 *
 * Two options rather than four, which is what the textbook exercise is and what
 * the harvested data supports: the pairs are curated so that both elements sit
 * in the same period or the same group, because the rules this level teaches
 * disagree on a diagonal comparison. A run draws two of the twelve, so guessing
 * both is a 1-in-4 shot at two of ten questions — the trade for asking the
 * comparison in the form a student will meet it in.
 */
function makeTrendQuestion(trend: TrendQuestion): Question {
  const info = TREND_INFO[trend.trendType];
  const other =
    trend.answerSymbol === trend.element1Symbol ? trend.element2Symbol : trend.element1Symbol;
  const nameOf = (symbol: string) => {
    const element = ELEMENTS.find((e) => e.symbol === symbol);
    return element ? `${element.name} (${symbol})` : symbol;
  };

  return {
    type: 'trend',
    text: trend.question,
    options: shuffleArray([nameOf(trend.answerSymbol), nameOf(other)]),
    correctOption: nameOf(trend.answerSymbol),
    explanation: `${trend.explanation} Regla: ${info.rule}`,
    highlightSymbols: [trend.element1Symbol, trend.element2Symbol],
    rule: info.rule,
  };
}

/** Exported for tests: the level's whole question pool for one run. */
export function generateQuestions(): Question[] {
  const questions: Question[] = [];
  const classifyElements = pickRandom(CLASSIFY_POOL, 4);

  for (const el of classifyElements) {
    questions.push(makeClassifyQuestion(el));
  }

  questions.push(makeOrderQuestion());
  questions.push(makeOrderQuestion());

  // Two different groups: drawn independently, a run asked the same one twice
  // a quarter of the time.
  for (const q of pickRandom(GROUP_QUESTIONS, 2)) {
    questions.push(makeGroupQuestion(q));
  }

  // Two trends, drawn from different trend types so a run never asks the same
  // rule twice.
  const trendTypes = shuffleArray([...new Set(TREND_QUESTIONS.map((q) => q.trendType))]).slice(
    0,
    2
  );
  for (const trendType of trendTypes) {
    const forType = TREND_QUESTIONS.filter((q) => q.trendType === trendType);
    questions.push(makeTrendQuestion(shuffleArray(forType)[0]));
  }

  return shuffleArray(questions);
}

const TOTAL = 10;

/**
 * Whether a question's options are short enough to sit two to a row on a phone
 * without a word breaking: the orderings (`N < S < Ge`), the three kinds of
 * element and the trend pairs (`Brennisteinn (S)`), but not the group
 * sentences. Twelve letters is the longest word a half-width option holds at
 * 320 px.
 */
export function optionsTwoUp(options: string[]): boolean {
  return options.every((o) => o.length <= 16 && o.split(' ').every((w) => w.length <= 12));
}

function hintFor(question: Question): string {
  if (question.type === 'trend') {
    return `Finndu bæði frumefnin í lotukerfinu. Eru þau í sömu lotu (láréttri röð) eða sama flokki (lóðréttum dálki)? Reglan er: ${question.rule}`;
  }
  if (question.type === 'classify') {
    return 'Skoðaðu hvar frumefnið er í lotukerfinu: hálfmálmar mynda þrep niður til hægri. Málmar eru vinstra megin við þrepið og neðan við það, málmleysingjar hægra megin og ofan við það.';
  }
  if (question.type === 'order-by-mass') {
    return 'Meðalatómmassi vex almennt með sætistölunni, tölunni efst í reitnum.';
  }
  return 'Frumefnin þrjú eru í sama flokki (dálki). Finndu þau í lotukerfinu og lestu númer flokksins fyrir ofan dálkinn.';
}

export function Level2({ onBack, onComplete }: Level2Props) {
  const [showIntro, setShowIntro] = useKept('Level2.showIntro', true);
  useEscapeKey(onBack, showIntro);
  const [questions, setQuestions] = useKept<Question[]>('Level2.questions', generateQuestions);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done, correctCount } = run;
  const question = questions[index];
  const [picked, setPicked] = useKept<string | null>('Level2.picked', null);
  const [showHint, setShowHint] = useKept('Level2.showHint', false);
  const [retries, setRetries] = useKept('Level2.retries', 0);
  const choicesRef = useRef<HTMLDivElement>(null);
  const laptop = useIsWide();

  // The teaching page, the practice and the result each replace the screen: it
  // opens at its top, with its heading focused, at every width.
  const screen = showIntro ? 'intro' : done ? 'done' : 'play';
  useScreenTop(screen, { anyWidth: true });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, TOTAL);
  }, [done, correctCount]);

  if (showIntro) {
    return (
      <TeachingPage
        title={TITLE}
        tint="from-blue-50"
        onBack={onBack}
        onStart={() => setShowIntro(false)}
      >
        <h2 className="text-xl font-bold text-warm-800">Mynstur í lotukerfinu</h2>

        <InfoBox heading="Málmar, málmleysingjar og hálfmálmar" level={3}>
          <p>
            <strong>Hálfmálmar</strong> mynda þrep niður til hægri: B, Si, Ge og As.{' '}
            <strong>Málmar</strong> eru vinstra megin við þrepið og neðan við það og flest frumefni
            eru málmar. <strong>Málmleysingjar</strong> eru hægra megin við þrepið og ofan við það.
          </p>
        </InfoBox>

        <InfoBox kind="watch" level={3}>
          <p>Vetni (H) er málmleysingi, þótt það standi efst til vinstri hjá málmunum.</p>
        </InfoBox>

        <InfoBox heading="Fjórir flokkar" level={3}>
          <ul className="space-y-1">
            <li>
              <strong>Flokkur 1:</strong> alkalímálmar (Li, Na, K …), 1 gildisrafeind
            </li>
            <li>
              <strong>Flokkur 2:</strong> jarðalkalímálmar (Be, Mg, Ca …), 2 gildisrafeindir
            </li>
            <li>
              <strong>Flokkur 17:</strong> halógen (F, Cl, Br …), 7 gildisrafeindir
            </li>
            <li>
              <strong>Flokkur 18:</strong> eðalgös (He, Ne, Ar …), fullt ysta hvolf
            </li>
          </ul>
        </InfoBox>

        <InfoBox heading="Lotubundnir eiginleikar" level={3}>
          <p>
            Þrír eiginleikar breytast eftir reglu í lotukerfinu. Allir eiga þeir sér sömu skýringu:
            hversu fast kjarninn heldur í ystu rafeindirnar. Aðdráttaraflið sem þær finna í raun
            fyrir frá kjarnanum kallast <strong>virk kjarnhleðsla</strong>.
          </p>
          <ul className="mt-3 space-y-3">
            {(Object.keys(TREND_INFO) as (keyof typeof TREND_INFO)[]).map((key) => (
              <li key={key}>
                <strong>{TREND_INFO[key].name}:</strong> {TREND_INFO[key].description}
                <p className="mt-0.5">{TREND_INFO[key].rule}</p>
              </li>
            ))}
          </ul>
        </InfoBox>

        <InfoBox heading="Meðalatómmassi" level={3}>
          <p>
            Meðalatómmassi, talan neðst í reitnum, vex almennt með sætistölunni: frá vinstri til
            hægri eftir lotunni og svo áfram í næstu lotu fyrir neðan.
          </p>
        </InfoBox>

        <InfoBox kind="watch" level={3}>
          <p>
            Massinn vex ekki alltaf með sætistölunni. Argon (sætistala 18) hefur hærri
            meðalatómmassa en kalíum (sætistala 19) og kóbalt (27) hærri en nikkel (28), því
            meðalatómmassi ræðst líka af fjölda nifteinda í samsætum frumefnisins. Þess vegna er
            lotukerfinu raðað eftir sætistölu en ekki massa.
          </p>
        </InfoBox>
      </TeachingPage>
    );
  }

  const again = () => {
    if (run.restart().fresh) setQuestions(generateQuestions());
    setPicked(null);
    setShowHint(false);
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 phone:p-2">
        <ResultScreen
          title={TITLE}
          correct={correctCount}
          total={TOTAL}
          onMenu={onBack}
          onAgain={again}
        />
      </div>
    );
  }

  // --- Practice ---
  // A question with two options has one try: with one option ruled out, a
  // second try would only be handed the other (docs/game-ux-standard.md).
  const oneTry = question.options.length === 2;
  // The answer is out after a right answer, after a second wrong one, and after
  // the one try of a two-option question.
  const known = answered && (run.isRight || run.showAnswer || oneTry);

  // The table is what the question is read from, not an answer key. Whichever
  // datum the question asks about is masked until the answer is out, so it
  // stays masked through a first wrong try.
  const showCategories =
    known || (question.type !== 'classify' && question.type !== 'group-property');
  const showMasses = known || question.type !== 'order-by-mass';

  const table = (
    <PeriodicTable
      highlightedElements={new Set(question.highlightSymbols)}
      interactive={false}
      showCategories={showCategories}
      showMasses={showMasses}
      note={
        showCategories && showMasses
          ? 'Frumefnin í spurningunni eru með dökkum ramma.'
          : showCategories
            ? 'Meðalatómmassinn er falinn þar til svarið er komið fram. Notaðu regluna um sætistöluna.'
            : 'Litirnir eru faldir þar til svarið er komið fram. Notaðu sæti frumefnisins í töflunni.'
      }
    />
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-2 sm:p-4 phone:p-2">
      <div className={`mx-auto ${laptop ? 'max-w-[86rem]' : 'max-w-6xl'}`}>
        <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <TableFrame
          picked={picked}
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => choicesRef.current}
          table={table}
          prompt={
            <p
              id="lotukerfid-question"
              className="text-lg sm:text-xl font-bold text-warm-800 phone:text-lg"
            >
              {question.text}
            </p>
          }
          hint={showHint ? hintFor(question) : null}
          control={
            <Choices
              groupRef={choicesRef}
              labelledBy="lotukerfid-question"
              options={question.options}
              chosen={picked}
              onChoose={setPicked}
              disabled={answered}
              twoUp={optionsTwoUp(question.options)}
              dense={laptop}
            />
          }
          verdict={
            answered ? (
              <FeedbackPanel
                key={`${index}-${run.attempts}`}
                feedback={{
                  isCorrect: run.isRight,
                  // A first wrong try is told the rule to apply, and not the
                  // answer; the explanation, which states it, waits.
                  explanation: known ? question.explanation : level2FirstTry(question.type),
                  // Outside the collapsible explanation, so it is the one thing
                  // a student who reads nothing else still sees.
                  misconception:
                    known && !run.isRight ? level2Misconception(question.type) : undefined,
                }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            <PracticeActions
              run={oneTry ? { ...run, canRetry: false } : run}
              canCheck={picked !== null}
              onCheck={() => run.check(picked === question.correctOption)}
              onRetry={() => {
                run.retry();
                setPicked(null);
                setRetries((n) => n + 1);
              }}
              onNext={() => {
                run.next();
                setPicked(null);
                setShowHint(false);
              }}
              secondary={showHint ? undefined : <HintButton onClick={() => setShowHint(true)} />}
            />
          }
        />
      </div>
    </div>
  );
}

export default Level2;
