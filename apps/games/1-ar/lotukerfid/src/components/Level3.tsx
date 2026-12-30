import { useEffect, useRef, type ChangeEvent, type KeyboardEvent } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TableFrame,
  Unbroken,
  usePhoneOnSide,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import {
  DECIMAL_INPUT_PROPS,
  formatDecimal,
  parseStudentNumber,
  shuffleArray,
  useArmedSince,
  useIsWide,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { ELEMENTS, nameInSentence, type Element } from '../data/elements';
import { chargeText, ionFormula, IONS, signedCharge, WORKED_IONS, type Ion } from '../data/ions';
import {
  AVERAGE_MASS_TOLERANCE,
  averageMass,
  ISOTOPE_SAMPLES,
  WORKED_SAMPLE,
  type IsotopeSample,
} from '../data/isotopes';
import {
  averageMassMisconception,
  ionMisconception,
  particleMisconception,
} from '../utils/misconceptions';
import { PeriodicTable } from './PeriodicTable';
import { TeachingPage } from './TeachingPage';

/** The level's name: on its menu card, its bar and its result. */
const TITLE = '1. Atómbygging';

interface Level3Props {
  onBack: () => void;
  /** Called as the result screen opens. */
  onComplete: (correct: number, total: number) => void;
}

type QuestionType =
  'protons' | 'electrons' | 'neutrons' | 'identify-by-particles' | 'ion-electrons' | 'average-mass';

export interface Question {
  type: QuestionType;
  element: Element;
  text: string;
  correctAnswer: number;
  explanation: string;
  /** For identify-by-particles: the element must be clicked on the table */
  requiresTableClick?: boolean;
  /** For ion-electrons: the ion asked about. */
  ion?: Ion;
  /** For average-mass: the sample, whose answer is a decimal in amu. */
  sample?: IsotopeSample;
}

/** A number as the book prints it, with a decimal comma and its own decimals. */
const asPrinted = (n: number) => String(n).replace('.', ',');

const elementOf = (symbol: string) => ELEMENTS.find((e) => e.symbol === symbol)!;

const COUNT_WORDS = ['', '', 'tveggja', 'þriggja'];

function averageMassText(sample: IsotopeSample): string {
  const parts = sample.isotopes.map(
    (iso) =>
      `${asPrinted(iso.percent)} % ${sample.symbol}-${iso.massNumber} (${asPrinted(iso.mass)} amu)`
  );
  const list = parts.slice(0, -1).join(', ') + ' og ' + parts[parts.length - 1];
  return `${sample.name} er blanda ${COUNT_WORDS[sample.isotopes.length]} samsæta: ${list}. Hver er meðalatómmassi ${sample.genitive}?`;
}

/** Exported for tests: whether a typed answer is right. */
export function isRight(question: Question, value: number): boolean {
  if (question.type === 'average-mass') {
    return Math.abs(value - question.correctAnswer) <= AVERAGE_MASS_TOLERANCE;
  }
  return value === question.correctAnswer;
}

function pickRandom<T>(arr: T[], n: number): T[] {
  return shuffleArray(arr).slice(0, n);
}

function neutronCount(el: Element): number {
  return el.massNumber - el.atomicNumber;
}

/**
 * A count and its noun, agreeing the way Icelandic agrees them: a number that
 * ends in 1, other than 11, takes the singular — `1 róteind`, `21 róteind`,
 * `31 rafeind`, but `11 róteindir`. The pool reaches Z = 1, 21 and 31, so a
 * template that always writes the plural is wrong for vetni, skandíum and gallíum.
 */
function particleCount(n: number, singular: string, plural: string): string {
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? singular : plural}`;
}

/** The element worked out on the teaching page, whose counts no question asks for. */
const WORKED_ELEMENT = 'C';

/** Exported for tests: the level's whole question pool for one run. */
export function generateQuestions(): Question[] {
  const pool = pickRandom(
    ELEMENTS.filter((e) => e.period <= 4 && e.symbol !== WORKED_ELEMENT),
    12
  );
  const questions: Question[] = [];

  // 2 proton questions
  for (let i = 0; i < 2; i++) {
    const el = pool[i];
    questions.push({
      type: 'protons',
      element: el,
      text: `Hversu margar róteindir hefur ${nameInSentence(el)} (${el.symbol})?`,
      correctAnswer: el.atomicNumber,
      // Written with the name as the subject: `Sætistala X` wants X in the
      // genitive, and `það` fits only the neuter names.
      explanation: `${el.name} hefur sætistöluna ${el.atomicNumber} og því ${particleCount(el.atomicNumber, 'róteind', 'róteindir')}. Fjöldi róteinda er sætistalan.`,
    });
  }

  // 2 electron questions
  for (let i = 2; i < 4; i++) {
    const el = pool[i];
    questions.push({
      type: 'electrons',
      element: el,
      text: `Hversu margar rafeindir hefur ${nameInSentence(el)} (${el.symbol}) sem hlutlaust atóm?`,
      correctAnswer: el.atomicNumber,
      explanation: `Hlutlaust atóm hefur jafnmargar rafeindir og róteindir. ${el.name} hefur ${particleCount(el.atomicNumber, 'rafeind', 'rafeindir')}.`,
    });
  }

  // 2 neutron questions
  for (let i = 4; i < 6; i++) {
    const el = pool[i];
    const n = neutronCount(el);
    questions.push({
      type: 'neutrons',
      element: el,
      text: `Hversu margar nifteindir hefur ${nameInSentence(el)}-${el.massNumber} (${el.symbol}-${el.massNumber})?`,
      correctAnswer: n,
      explanation: `Nifteindir = massatala − sætistala = ${el.massNumber} − ${el.atomicNumber} = ${n}.`,
    });
  }

  // 2 identify-by-particles questions
  for (let i = 6; i < 8; i++) {
    const el = pool[i];
    const n = neutronCount(el);
    questions.push({
      type: 'identify-by-particles',
      element: el,
      text: `Hvaða frumefni hefur ${particleCount(el.atomicNumber, 'róteind', 'róteindir')} og ${particleCount(n, 'nifteind', 'nifteindir')}?`,
      correctAnswer: el.atomicNumber,
      explanation: `Frumefni með ${particleCount(el.atomicNumber, 'róteind', 'róteindir')} er ${nameInSentence(el)} (${el.symbol}). Sætistalan ræður hvaða frumefni það er.`,
      requiresTableClick: true,
    });
  }

  // 2 ion questions: the electrons of an ion the main groups form
  for (const ion of pickRandom(
    IONS.filter((i) => !WORKED_IONS.includes(i.symbol)),
    2
  )) {
    const el = elementOf(ion.symbol);
    const electrons = el.atomicNumber - ion.charge;
    const lostOrGained =
      ion.charge > 0
        ? `hefur misst ${particleCount(ion.charge, 'rafeind', 'rafeindir')}`
        : `hefur fengið ${particleCount(-ion.charge, 'rafeind', 'rafeindir')}`;
    questions.push({
      type: 'ion-electrons',
      element: el,
      ion,
      text: `Hversu margar rafeindir hefur ${ion.name} (${ionFormula(ion)})?`,
      correctAnswer: electrons,
      explanation: `${el.name} hefur sætistöluna ${el.atomicNumber}, svo hlutlausa atómið hefur ${particleCount(el.atomicNumber, 'rafeind', 'rafeindir')}. ${ionFormula(ion)} ${lostOrGained} og hefur því ${particleCount(electrons, 'rafeind', 'rafeindir')}: ${el.atomicNumber} − (${signedCharge(ion.charge)}) = ${electrons}. Róteindirnar eru áfram ${el.atomicNumber}.`,
    });
  }

  // 2 average-mass questions, from the book's samples
  for (const sample of pickRandom(
    ISOTOPE_SAMPLES.filter((s) => s !== WORKED_SAMPLE),
    2
  )) {
    const want = averageMass(sample);
    const terms = sample.isotopes
      .map((iso) => `${formatDecimal(iso.percent / 100, 4)} × ${asPrinted(iso.mass)}`)
      .join(' + ');
    questions.push({
      type: 'average-mass',
      element: elementOf(sample.symbol),
      sample,
      text: averageMassText(sample),
      correctAnswer: want,
      explanation: `Meðalatómmassi er summan af gnægð × massa hverrar samsætu: ${terms} = ${formatDecimal(want, 2)} amu. ${sample.note}`,
    });
  }

  return shuffleArray(questions);
}

const TOTAL = 12;

function hintFor(question: Question): string {
  if (question.type === 'protons') {
    return 'Fjöldi róteinda er sætistalan. Finndu frumefnið í lotukerfinu og lestu töluna efst í reitnum.';
  }
  if (question.type === 'electrons') {
    return 'Hlutlaust atóm hefur jafnmargar rafeindir og róteindir og fjöldi róteinda er sætistalan.';
  }
  if (question.type === 'neutrons') {
    return 'Nifteindir = massatala − sætistala. Massatalan er talan í heiti samsætunnar, til dæmis 13 í kolefni-13, en ekki meðalatómmassinn neðst í reitnum.';
  }
  if (question.type === 'ion-electrons') {
    return 'Byrjaðu á sætistölunni: svo margar rafeindir hefur hlutlausa atómið. Jákvæð jón hefur misst rafeindir en neikvæð jón fengið þær og hleðslan segir hve margar.';
  }
  if (question.type === 'average-mass') {
    return 'Margfaldaðu massa hverrar samsætu með gnægð hennar sem hlutfalli (80,1 % = 0,801) og leggðu saman.';
  }
  return 'Sætistalan, fjöldi róteinda, ræður hvaða frumefni þetta er. Leitaðu að þeirri sætistölu í lotukerfinu.';
}

/**
 * The reason under a first wrong verdict: what the answer given shows, or the
 * rule to apply, and never the answer. `given` is the number typed, or the
 * sætistala of the cell picked. Exported for tests.
 */
export function firstTryText(question: Question, given: number): string {
  const slip = misconceptionFor(question, given);
  if (question.requiresTableClick) {
    const cell = ELEMENTS.find((e) => e.atomicNumber === given);
    const chose = cell
      ? `Þú valdir ${cell.symbol} (${nameInSentence(cell)}), sem hefur sætistöluna ${cell.atomicNumber}. `
      : '';
    return chose + (slip ?? 'Sætistalan, fjöldi róteinda, ræður hvaða frumefni þetta er.');
  }
  if (question.type !== 'average-mass' && !Number.isInteger(given)) {
    return 'Eindir eru taldar í heilum tölum.';
  }
  return slip ?? hintFor(question);
}

/** The misconception slot, read from the number the student gave. */
function misconceptionFor(question: Question, given: number): string | undefined {
  if (question.type === 'ion-electrons' && question.ion) {
    return ionMisconception(question.element.atomicNumber, question.ion.charge, given);
  }
  if (question.type === 'average-mass' && question.sample) {
    return averageMassMisconception(
      question.sample.isotopes,
      question.correctAnswer,
      given,
      AVERAGE_MASS_TOLERANCE
    );
  }
  if (question.type === 'ion-electrons' || question.type === 'average-mass') return undefined;
  return particleMisconception(question.type, question.element, given);
}

/** The book's table for an average mass: each isotope's mass, abundance and share. */
function IsotopeCard({ sample }: { sample: IsotopeSample }) {
  return (
    <div className="bg-warm-50 rounded-xl border-2 border-warm-200 p-4 phone:p-3">
      <h3 className="font-bold text-warm-800 mb-2">Samsætur {sample.genitive}</h3>
      <table className="w-full text-sm text-right font-mono">
        <thead>
          <tr className="text-warm-500 text-xs">
            <th className="text-left font-normal">Samsæta</th>
            <th className="font-normal">Massi (amu)</th>
            <th className="font-normal">Gnægð</th>
            <th className="font-normal">Massi × gnægð</th>
          </tr>
        </thead>
        <tbody>
          {sample.isotopes.map((iso) => (
            <tr key={iso.massNumber}>
              <td className="text-left">
                {sample.symbol}-{iso.massNumber}
              </td>
              <td>{asPrinted(iso.mass)}</td>
              <td>{asPrinted(iso.percent)} %</td>
              <td>{formatDecimal((iso.mass * iso.percent) / 100, 3)}</td>
            </tr>
          ))}
          <tr className="border-t border-warm-300 font-bold">
            <td className="text-left font-sans" colSpan={3}>
              Meðalatómmassi
            </td>
            <td>{formatDecimal(averageMass(sample), 2)} amu</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function Level3({ onBack, onComplete }: Level3Props) {
  const [showIntro, setShowIntro] = useKept('Level3.showIntro', true);
  useEscapeKey(onBack, showIntro);
  const [questions, setQuestions] = useKept<Question[]>('Level3.questions', generateQuestions);
  const run = usePracticeRun(TOTAL);
  const { index, answered, done, correctCount } = run;
  const question = questions[index];
  const [input, setInput] = useKept('Level3.input', '');
  /** The cell picked on an identify-by-particles question. */
  const [picked, setPicked] = useKept<string | null>('Level3.picked', null);
  /** What the student last answered, so the verdict can read it. */
  const [given, setGiven] = useKept<number | null>('Level3.given', null);
  /** What is in the field could not be read as a number. It is not an answer. */
  const [unreadable, setUnreadable] = useKept('Level3.unreadable', false);
  const [showHint, setShowHint] = useKept('Level3.showHint', false);
  const [retries, setRetries] = useKept('Level3.retries', 0);
  // Enter in the answer field waits 400 ms after `Reyna aftur`, as `Athuga` does.
  const afterRetry = useArmedSince(400);
  const inputRef = useRef<HTMLInputElement>(null);
  const laptop = useIsWide();
  const onSide = usePhoneOnSide();

  // The teaching page, the practice and the result each replace the screen: it
  // opens at its top, at every width. The practice opens with focus in the
  // answer field where its first question is typed, and on its heading where
  // the answer is a cell of the table.
  const screen = showIntro ? 'intro' : done ? 'done' : 'play';
  useScreenTop(screen, { anyWidth: true, focus: inputRef });

  // The result is recorded as its screen opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, TOTAL);
  }, [done, correctCount]);

  const reset = () => {
    setInput('');
    setPicked(null);
    setGiven(null);
    setUnreadable(false);
    setShowHint(false);
  };

  if (showIntro) {
    return (
      <TeachingPage
        title={TITLE}
        tint="from-purple-50"
        onBack={onBack}
        onStart={() => setShowIntro(false)}
      >
        <h2 className="text-xl font-bold text-warm-800">Róteindir, nifteindir og rafeindir</h2>

        <InfoBox heading="Þrjár eindir" level={3}>
          <ul className="space-y-2">
            <li>
              <strong>Róteindir</strong> eru jákvætt hlaðnar og í kjarnanum. Fjöldi þeirra er{' '}
              <strong>sætistalan</strong>.
            </li>
            <li>
              <strong>Nifteindir</strong> eru óhlaðnar og líka í kjarnanum. Róteindir og nifteindir
              samanlagt gefa <strong>massatöluna</strong>, svo nifteindir = massatala − sætistala.
            </li>
            <li>
              <strong>Rafeindir</strong> eru neikvætt hlaðnar og utan kjarnans. Hlutlaust atóm hefur
              jafnmargar rafeindir og róteindir.
            </li>
          </ul>
        </InfoBox>

        <InfoBox heading="Dæmi: kolefni-12" level={3}>
          <p>
            Talan í heitinu er massatalan. Kolefni-12 er líka skrifað C-12 eða ¹²C.{' '}
            <strong>Samsætur</strong> sama frumefnis, til dæmis C-12 og C-13, hafa jafnmargar
            róteindir en mismargar nifteindir.
          </p>
          <ul className="mt-2 space-y-1">
            <li>
              Sætistalan er 6: <strong>6 róteindir</strong>
            </li>
            <li>
              Atómið er hlutlaust: <strong>6 rafeindir</strong>
            </li>
            <li>
              Massatalan er 12: 12 − 6 = <strong>6 nifteindir</strong>
            </li>
          </ul>
        </InfoBox>

        <InfoBox heading="Hvar finn ég upplýsingarnar?" level={3}>
          <p>
            Í reit frumefnisins í lotukerfinu: sætistalan er efst (6 fyrir C) og meðalatómmassinn er
            neðst (12,0 fyrir C).
          </p>
        </InfoBox>

        <InfoBox kind="watch" level={3}>
          <p>
            Meðalatómmassinn er ekki massatala. Hann er meðaltal yfir samsætur frumefnisins, en
            massatala á við eina samsætu og er alltaf heil tala. Hana lestu úr heiti samsætunnar í
            spurningunni, ekki úr töflunni.
          </p>
        </InfoBox>

        <InfoBox heading="Jónir: rafeindum bætt við eða þær teknar burt" level={3}>
          <p>
            Atóm sem missir rafeindir verður jákvætt hlaðið og kallast <strong>katjón</strong>. Atóm
            sem fær rafeindir verður neikvætt hlaðið og kallast <strong>anjón</strong>. Róteindirnar
            breytast ekki og því ekki frumefnið heldur.
          </p>
          <ul className="mt-2 space-y-1">
            <li>
              Na hefur 11 rafeindir. Na⁺ hefur misst eina: <strong>10 rafeindir</strong>
            </li>
            <li>
              O hefur 8 rafeindir. O²⁻ hefur fengið tvær: <strong>10 rafeindir</strong>
            </li>
          </ul>
        </InfoBox>

        <InfoBox heading="Meðalatómmassi: vegið meðaltal" level={3}>
          <p>
            Algeng samsæta vegur þyngra í meðaltalinu en sjaldgæf. Hlutfall samsætunnar af öllum
            atómum frumefnisins kallast <strong>gnægð</strong>. Massi atóma er mældur í
            atómmassaeiningum, <strong>amu</strong>.
          </p>
          <p className="mt-2">
            <Unbroken text="Dæmi: Bór er {19,9 %} {B-10} {(10,0129 amu)} og {80,1 %} {B-11} {(11,0093 amu)}." />
          </p>
          <p className="mt-2 font-mono">
            0,199 × 10,0129 + 0,801 × 11,0093 ={' '}
            <strong className="whitespace-nowrap">10,81 amu</strong>
          </p>
        </InfoBox>
      </TeachingPage>
    );
  }

  const again = () => {
    if (run.restart().fresh) setQuestions(generateQuestions());
    reset();
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white p-4 phone:p-2">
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
  const onTable = !!question.requiresTableClick;
  // The answer is out after a right answer and after a second wrong one.
  const known = answered && (run.isRight || run.showAnswer);

  const check = () => {
    if (answered) return;
    if (onTable) {
      const cell = ELEMENTS.find((e) => e.symbol === picked);
      if (!cell) return;
      setGiven(cell.atomicNumber);
      run.check(cell.atomicNumber === question.correctAnswer);
      return;
    }
    if (!input.trim()) return;
    // Read the whole number, not its integer prefix: `parseInt` took 6.5 as 6
    // and marked it right. A count of particles that is not whole is wrong.
    const value = parseStudentNumber(input);
    if (Number.isNaN(value)) {
      // Not an answer, so not a try: the field is sent back for editing.
      setUnreadable(true);
      return;
    }
    setGiven(value);
    run.check(isRight(question, value));
  };

  const answerField = {
    ref: inputRef,
    id: 'lotukerfid-answer',
    enterKeyHint: 'done' as const,
    autoComplete: 'off',
    value: input,
    // Closed while a verdict shows; `Reyna aftur` opens it again with the
    // answer still in it. Read-only rather than disabled, so it keeps its place
    // in the tab order and nothing on screen moves.
    readOnly: answered,
    'aria-describedby': unreadable ? 'lotukerfid-unreadable' : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setInput(e.target.value);
      setUnreadable(false);
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      // `Reyna aftur` returns focus here with the answer still in the field, so
      // a second Enter on it would check the same answer and spend the second try.
      if (isEnterPress(e)) afterRetry.guard(check)();
    },
    className:
      'min-w-0 flex-1 px-4 py-3 border-2 border-warm-300 rounded-xl focus:border-kvenno-orange focus:outline-none text-lg font-mono read-only:bg-warm-50 read-only:text-warm-700 phone:px-3 phone:py-2',
  };

  const table = onTable ? (
    <PeriodicTable
      onElementClick={(element) => setPicked(element.symbol)}
      selectedElement={picked}
      answerElement={known ? question.element.symbol : null}
      interactive={!answered}
    />
  ) : (
    // The table prints the very average an average-mass question asks for, so
    // its masses wait for the answer, as part 3 hides them.
    <PeriodicTable
      answerElement={known ? question.element.symbol : null}
      interactive={false}
      showMasses={known || question.type !== 'average-mass'}
      note={
        question.type === 'average-mass' && !known
          ? 'Meðalatómmassinn er falinn þar til svarið er komið fram. Reiknaðu hann út frá samsætunum.'
          : undefined
      }
    />
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white p-2 sm:p-4 phone:p-2">
      <div className={`mx-auto ${laptop ? 'max-w-[86rem]' : 'max-w-6xl'}`}>
        <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total: TOTAL }} />

        <TableFrame
          picked={picked}
          itemKey={String(index)}
          answered={answered}
          retries={retries}
          retryFocus={() => (onTable ? null : inputRef.current)}
          itemFocus={() => (onTable ? null : inputRef.current)}
          table={table}
          tableLast={!onTable}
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
                  Veldu reit í lotukerfinu{laptop || onSide ? '' : ' hér fyrir neðan'}.
                </p>
              )}
            </>
          }
          hint={showHint ? hintFor(question) : null}
          control={
            onTable ? undefined : (
              <div
                className={
                  laptop ? '' : 'mx-auto max-w-md rounded-xl bg-white p-4 shadow-md phone:p-3'
                }
              >
                <div className="flex items-center gap-3 phone:gap-2">
                  <label
                    htmlFor="lotukerfid-answer"
                    className="shrink-0 text-sm font-medium text-warm-700"
                  >
                    Svar:
                  </label>
                  {/* A count is whole, so its field is type="number"; an average
                      mass is a decimal, which that type would eat the comma of. */}
                  {question.type === 'average-mass' ? (
                    <input {...DECIMAL_INPUT_PROPS} {...answerField} placeholder="t.d. 12,01" />
                  ) : (
                    <input
                      type="number"
                      inputMode="numeric"
                      {...answerField}
                      placeholder="t.d. 12"
                    />
                  )}
                </div>
                {unreadable && (
                  <p
                    id="lotukerfid-unreadable"
                    role="alert"
                    className="mt-2 text-sm text-amber-800"
                  >
                    Þetta er ekki tala. Skrifaðu svarið með tölustöfum, til dæmis 12,01.
                  </p>
                )}
              </div>
            )
          }
          verdict={
            answered ? (
              <>
                <FeedbackPanel
                  key={`${index}-${run.attempts}`}
                  feedback={{
                    isCorrect: run.isRight,
                    // A first wrong try is told what its answer shows, or the
                    // rule to apply; the explanation, which works the answer
                    // out, waits until the answer is out.
                    explanation: known
                      ? question.explanation
                      : given === null
                        ? ''
                        : firstTryText(question, given),
                    // Outside the collapsible explanation, so it is the one
                    // thing a student who reads nothing else still sees.
                    misconception:
                      known && !run.isRight && given !== null
                        ? misconceptionFor(question, given)
                        : undefined,
                  }}
                  config={{ showExplanation: true }}
                />
                {/* The particle breakdown, or the isotopes for an average mass:
                    both state the answer, so they come with it. */}
                {known &&
                  (question.sample ? (
                    <IsotopeCard sample={question.sample} />
                  ) : (
                    <div className="bg-warm-50 rounded-xl border-2 border-warm-200 p-4 phone:p-3">
                      <h3 className="font-bold text-warm-800 mb-2">
                        {question.ion
                          ? `${ionFormula(question.ion)}, hleðsla ${chargeText(question.ion.charge)}`
                          : `${question.element.name} (${question.element.symbol})`}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm phone:gap-2 max-md:phone-land:grid-cols-2">
                        <div className="bg-white rounded-lg p-2 border border-warm-200">
                          <div className="text-warm-500 text-xs">Róteindir</div>
                          <div className="font-bold text-lg">{question.element.atomicNumber}</div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-warm-200">
                          <div className="text-warm-500 text-xs">Rafeindir</div>
                          <div className="font-bold text-lg">
                            {question.element.atomicNumber - (question.ion?.charge ?? 0)}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-warm-200">
                          <div className="text-warm-500 text-xs">Massatala</div>
                          <div className="font-bold text-lg">{question.element.massNumber}</div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-warm-200">
                          <div className="text-warm-500 text-xs">Nifteindir</div>
                          <div className="font-bold text-lg">{neutronCount(question.element)}</div>
                        </div>
                      </div>
                      <p className="text-xs text-warm-600 mt-2 text-center">
                        {/* Only a question on nifteindir names its isotope; the others are
                            answered without one, so the card says which one it counts. */}
                        {question.type !== 'neutrons' &&
                          `Hér er talið í algengustu samsætunni, ${nameInSentence(question.element)}-${question.element.massNumber}. `}
                        Massatala = róteindir + nifteindir
                      </p>
                    </div>
                  ))}
              </>
            ) : null
          }
          actions={
            <PracticeActions
              run={run}
              canCheck={onTable ? picked !== null : input.trim() !== ''}
              onCheck={check}
              onRetry={() => {
                afterRetry.mark();
                run.retry();
                setPicked(null);
                setRetries((n) => n + 1);
              }}
              onNext={() => {
                run.next();
                reset();
              }}
              secondary={showHint ? undefined : <HintButton onClick={() => setShowHint(true)} />}
            />
          }
        />
      </div>
    </div>
  );
}

export default Level3;
