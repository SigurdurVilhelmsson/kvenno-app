import { useEffect, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TableFrame,
  usePhoneOnSide,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import { formatDecimal, shuffleArray, useIsWide, useScreenTop } from '@shared/utils';

import {
  ELEMENTS,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  nameInSentence,
  type Element,
} from '../data/elements';
import { tableClickMisconception } from '../utils/misconceptions';
import { Choices } from './Choices';
import { PeriodicTable } from './PeriodicTable';
import { TeachingPage } from './TeachingPage';

/** The level's name: on its menu card, its bar and its result. */
const TITLE = '2. Þekkja frumefni';

/** Generate a one-line hint tailored to the question type. Exported for tests. */
export function hintFor(question: Question): string {
  const el = question.element;
  // Mid-sentence, so lower-case: a category is a common noun.
  const categoryLabel = CATEGORY_LABELS[el.category].toLowerCase();
  if (question.type === 'find-by-name') {
    return `${el.name} er ${categoryLabel}. Leitaðu í lotu ${el.period}.`;
  }
  if (question.type === 'find-by-position') {
    return `Lota er lárétt röð og flokkur lóðréttur dálkur. Númer flokkanna standa fyrir ofan töfluna og númer lotanna vinstra megin við hana. Nafnið byrjar á „${el.name.charAt(0).toUpperCase()}“.`;
  }
  // name-by-symbol
  return `Frumefnið er ${categoryLabel}. Nafnið byrjar á „${el.name.charAt(0).toUpperCase()}“.`;
}

/**
 * The reason under a verdict once the answer is out: after a right answer, or
 * after a second wrong one. The panel prints `Rétt!` or `Rangt` itself, so
 * neither is repeated here. Exported for tests.
 */
export function feedbackText(question: Question, isCorrect: boolean): string {
  const el = question.element;
  const where = `í lotu ${el.period}, flokki ${el.group}`;
  return isCorrect
    ? `${el.name} (${el.symbol}) er ${where}.`
    : `Rétt svar: ${nameInSentence(el)} (${el.symbol}), ${where}.`;
}

/**
 * The reason under a first wrong verdict. It says what the student picked and
 * where the pick leaves them, and never what the answer is: a second try
 * follows. `picked` is the symbol of the cell, or the option's text. Exported
 * for tests.
 */
export function firstTryText(question: Question, picked: string): string {
  if (question.type === 'name-by-symbol') {
    const named = ELEMENTS.find((e) => e.name === picked);
    return named ? `${named.name} hefur táknið ${named.symbol}.` : '';
  }
  const cell = ELEMENTS.find((e) => e.symbol === picked);
  if (!cell) return '';
  const chose = `Þú valdir ${cell.symbol} (${nameInSentence(cell)})`;
  return question.type === 'find-by-name'
    ? `${chose}. Leitaðu að tákninu ${question.element.symbol} í lotukerfinu.`
    : `${chose}, sem er í lotu ${cell.period}, flokki ${cell.group}.`;
}

interface Level1Props {
  onBack: () => void;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
}

type QuestionType = 'find-by-name' | 'find-by-position' | 'name-by-symbol';

export interface Question {
  type: QuestionType;
  element: Element;
  text: string;
  /** For multiple-choice questions (name-by-symbol) */
  options?: string[];
  correctOption?: string;
}

/** Pick n unique random items */
function pickRandom<T>(arr: T[], n: number): T[] {
  return shuffleArray(arr).slice(0, n);
}

/** Generate 10 random questions across the 3 types. Exported for tests. */
export function generateQuestions(): Question[] {
  const pool = pickRandom(ELEMENTS, 20);
  const questions: Question[] = [];

  // 4 find-by-name questions
  for (let i = 0; i < 4; i++) {
    const el = pool[i];
    questions.push({
      type: 'find-by-name',
      element: el,
      text: `Hvar er ${nameInSentence(el)} (${el.symbol}) í lotukerfinu?`,
    });
  }

  // 3 find-by-position questions
  for (let i = 4; i < 7; i++) {
    const el = pool[i];
    questions.push({
      type: 'find-by-position',
      element: el,
      text: `Hvaða frumefni er í lotu ${el.period}, flokki ${el.group}?`,
    });
  }

  // 3 name-by-symbol questions (multiple choice)
  for (let i = 7; i < 10; i++) {
    const el = pool[i];
    const distractors = pickRandom(
      ELEMENTS.filter((e) => e.symbol !== el.symbol),
      3
    ).map((e) => e.name);
    const options = shuffleArray([...distractors, el.name]);
    questions.push({
      type: 'name-by-symbol',
      element: el,
      text: `Hvað heitir frumefnið með táknið ${el.symbol}?`,
      options,
      correctOption: el.name,
    });
  }

  return shuffleArray(questions);
}

const TOTAL = 10;

export function Level1({ onBack, onComplete }: Level1Props) {
  const [showIntro, setShowIntro] = useKept('Level1.showIntro', true);
  useEscapeKey(onBack, showIntro);
  const [questions, setQuestions] = useKept<Question[]>('Level1.questions', generateQuestions);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done, correctCount } = run;
  const question = questions[index];
  /** What the student has picked: a cell's symbol, or an option's text. */
  const [picked, setPicked] = useKept<string | null>('Level1.picked', null);
  const [showHint, setShowHint] = useKept('Level1.showHint', false);
  const [retries, setRetries] = useKept('Level1.retries', 0);
  const choicesRef = useRef<HTMLDivElement>(null);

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

  // A name-by-symbol question is answered from four options and needs no
  // table. Where the table has a column of its own it is shown all the same,
  // with the element ringed, so the screen does not change shape from one
  // question to the next and the student sees where the element stands.
  const laptop = useIsWide();
  const onSide = usePhoneOnSide();
  const beside = laptop || onSide;

  if (showIntro) {
    return (
      <TeachingPage
        title={TITLE}
        tint="from-green-50"
        onBack={onBack}
        onStart={() => setShowIntro(false)}
      >
        <h2 className="text-2xl font-bold text-warm-800 text-center">
          Hvernig á að lesa lotukerfið
        </h2>

        <InfoBox heading="Lotur (láréttar raðir)" level={3}>
          <p>
            Lotukerfið hefur <strong>7 lotur</strong>. Númer lotunnar segir hve mörg rafeindahvolf
            atómið hefur.
          </p>
          <p className="mt-2">
            Dæmi: Vetni (H) er í lotu 1 og hefur 1 rafeindahvolf. Natríum (Na) er í lotu 3 og hefur
            3 rafeindahvolf.
          </p>
        </InfoBox>

        <InfoBox heading="Flokkar (lóðréttir dálkar)" level={3}>
          <p>
            Flokkarnir eru <strong>18</strong>. Frumefni í sama flokki hafa svipaða efnaeiginleika,
            því atómin hafa yfirleitt jafnmargar <strong>gildisrafeindir</strong>, en það eru
            rafeindirnar á ysta hvolfinu.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Flokkur 1:</strong> alkalímálmar, 1 gildisrafeind
            </li>
            <li>
              <strong>Flokkur 18:</strong> eðalgös, fullt ysta hvolf
            </li>
          </ul>
        </InfoBox>

        <InfoBox heading="Hvernig finnur þú frumefni?" level={3}>
          <p>
            Í hverjum reit er <strong>sætistalan</strong> efst (fjöldi róteinda),{' '}
            <strong>efnatáknið</strong> í miðjunni (t.d. Na) og <strong>meðalatómmassinn</strong>{' '}
            neðst. <strong>Liturinn</strong> segir hvaða tegundar frumefnið er og litirnir eru
            skýrðir með töflunni.
          </p>
          <p className="mt-2">
            Dæmi: Kopar (Cu) er hliðarmálmur. Hliðarmálmarnir eru í miðri töflunni og kopar er í
            lotu 4. Málmarnir hægra megin við þá, til dæmis ál og blý, kallast tregir málmar.
          </p>
        </InfoBox>

        <InfoBox kind="watch" level={3}>
          <p>
            Taflan hér sýnir {ELEMENTS.length} af 118 frumefnum: öll í lotum 1 til 4 og sex að auki.
            Þess vegna eru eyður í lotum 5 og 6 og lotu 7 vantar.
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
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white p-4 phone:p-2">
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
  const onTable = question.type !== 'name-by-symbol';
  const answer = onTable ? question.element.symbol : question.correctOption!;
  // The answer is out after a right answer and after a second wrong one. Until
  // then nothing on screen says which cell or which option it is.
  const known = answered && (run.isRight || run.showAnswer);
  const pickedCell = onTable && picked ? (ELEMENTS.find((e) => e.symbol === picked) ?? null) : null;
  const colors = CATEGORY_COLORS[question.element.category];

  const explanation = !answered
    ? ''
    : known
      ? feedbackText(question, run.isRight)
      : firstTryText(question, picked ?? '');

  const table = (
    <PeriodicTable
      onElementClick={(element) => setPicked(element.symbol)}
      // A name-by-symbol question rings the cell it asks about from the start,
      // and its cells keep the names to themselves.
      highlightedElements={onTable ? undefined : new Set([question.element.symbol])}
      nameless={!onTable && !known}
      selectedElement={onTable ? picked : null}
      answerElement={onTable && known ? question.element.symbol : null}
      interactive={onTable && !answered}
    />
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white p-2 sm:p-4 phone:p-2">
      <div className={`mx-auto ${laptop ? 'max-w-[86rem]' : 'max-w-6xl'}`}>
        <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <TableFrame
          picked={picked}
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => (onTable ? null : choicesRef.current)}
          table={table}
          tableBesideOnly={!onTable}
          prompt={
            <>
              <p
                id="lotukerfid-question"
                className="text-lg sm:text-xl font-bold text-warm-800 phone:text-lg"
              >
                {question.text}
              </p>
              {/* Kept in place once the table is closed, so nothing under it
                  moves at Athuga; hidden, since there is no cell to pick then. */}
              {onTable && (
                <p
                  aria-hidden={answered || undefined}
                  className={`text-sm text-warm-600 mt-1 ${answered ? 'invisible' : ''}`}
                >
                  Veldu reit í lotukerfinu{beside ? '' : ' hér fyrir neðan'}.
                </p>
              )}
            </>
          }
          hint={showHint ? hintFor(question) : null}
          control={
            onTable ? undefined : (
              <Choices
                groupRef={choicesRef}
                labelledBy="lotukerfid-question"
                options={question.options!}
                chosen={picked}
                onChoose={setPicked}
                disabled={answered}
                twoUp
                dense={laptop}
              />
            )
          }
          verdict={
            answered ? (
              <>
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{
                    isCorrect: run.isRight,
                    explanation,
                    // Outside the collapsible explanation, so it is the one
                    // thing a student who reads nothing else still sees. Only a
                    // pick on the table carries enough to diagnose; an option
                    // does not say where in the table the student was looking.
                    misconception:
                      !run.isRight && pickedCell
                        ? tableClickMisconception(question.element, pickedCell)
                        : undefined,
                  }}
                  config={{ showExplanation: true }}
                />

                {/* The element's card, once the answer is out. Beside the table
                    the answer is ringed in the table itself, number and mass
                    with it, so the card is for one column, where the cell is
                    small or the table is not shown. */}
                {known && !beside && (
                  <div
                    className={`${colors.bg} ${colors.border} border-2 rounded-xl p-4 flex items-center gap-4 phone:p-3 phone:gap-3`}
                  >
                    <div
                      className={`w-16 h-16 shrink-0 rounded-lg ${colors.bg} ${colors.border} border-2 flex flex-col items-center justify-center`}
                    >
                      <span className="text-xs text-warm-500">{question.element.atomicNumber}</span>
                      <span className="text-2xl font-bold">{question.element.symbol}</span>
                    </div>
                    <div className="text-sm">
                      <div className="font-bold text-warm-800">{question.element.name}</div>
                      <div className="text-warm-600">
                        Sætistala: {question.element.atomicNumber}
                      </div>
                      {/* The number printed at the foot of each cell. The textbook
                          calls it meðalatómmassi and gives it in amu; the unit of
                          a mass per mole belongs to mólmassi, the next game. */}
                      <div className="text-warm-600">
                        Meðalatómmassi: {formatDecimal(question.element.atomicMass)} amu
                      </div>
                      <div className="text-warm-600">
                        Lota {question.element.period}, flokkur {question.element.group}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              canCheck={picked !== null}
              onCheck={() => run.check(picked === answer)}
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

export default Level1;
