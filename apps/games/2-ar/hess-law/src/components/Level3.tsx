import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  printDecimal,
  parseStudentNumber,
  revealSpan,
  useArmedSince,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
  isEnterPress,
} from '@shared/utils';

import { toSubscripts } from '../utils/formula-display';
import {
  FORMATION_ENTHALPIES,
  calculateDeltaHrxn,
  formationEnthalpy,
  answerTolerance,
  checkAnswer as checkAnswerTolerance,
} from '../utils/hess-calculations';
import { toggleSign } from '../utils/sign';
import { formationMethod, formationSlip } from '../utils/slips';
import { Notation } from './Notation';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL3_TITLE = '3. ΔH úr myndunarvermi';

interface Level3Props {
  /**
   * Called once, when the result opens: how many of the items were answered right, out of
   * how many. A right second try counts. The hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface Challenge {
  id: number;
  title: string;
  description: string;
  type: 'calculate' | 'reverse' | 'compare';
  equation: string;
  reactants: { formula: string; coefficient: number; deltaHf: number }[];
  products: { formula: string; coefficient: number; deltaHf: number }[];
  correctAnswer: number;
  unit: string;
  hint: string;
  explanation: string;
  unknownCompound?: string;
  givenDeltaHrxn?: number;
}

/** One side of an equation: a species, its coefficient, and its ΔH°f from the book. */
const term = (formula: string, coefficient: number) => ({
  formula,
  coefficient,
  deltaHf: formationEnthalpy(formula),
});

/** Answers are asked for, printed and graded to one decimal, as the book quotes them. */
const oneDecimal = (x: number) => Math.round(x * 10) / 10;

/** ΔH° for 2CO + O₂ → 2CO₂: twice the book's ΔH°c of CO, −283,0 kJ/mól (m68727). */
export const CO_COMBUSTION_RXN = 2 * -283.0;

/**
 * The challenges. Every ΔH°f comes from the shared table and every `calculate` answer is
 * derived from those values below, so an answer cannot disagree with the numbers the
 * level prints beside it (mobile-pass decision 9).
 */
/** A challenge as written: a `calculate` challenge's answer is derived, not typed. */
type ChallengeData = Omit<Challenge, 'correctAnswer'> & { correctAnswer?: number };

const challenges: Challenge[] = (
  [
    {
      id: 1,
      title: 'Bruni metans',
      description: 'Reiknaðu ΔH° fyrir bruna metans úr myndunarvermi efnanna.',
      type: 'calculate',
      equation: 'CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l)',
      reactants: [term('CH4(g)', 1), term('O2(g)', 2)],
      products: [term('CO2(g)', 1), term('H2O(l)', 2)],
      unit: 'kJ',
      hint: 'Margfaldaðu ΔH°f hvers efnis með stuðlinum. Leggðu myndefnin saman, leggðu hvarfefnin saman og dragðu seinni summuna frá þeirri fyrri.',
      explanation: 'ΔH° = [1 × (−393,51) + 2 × (−285,83)] − [1 × (−74,6) + 2 × (0)] = −890,6 kJ',
    },
    {
      id: 2,
      title: 'Myndun ammóníaks',
      description: 'Reiknaðu ΔH° fyrir myndun ammóníaks, eins og í Haber-Bosch-ferlinu.',
      type: 'calculate',
      equation: 'N₂(g) + 3H₂(g) → 2NH₃(g)',
      reactants: [term('N2(g)', 1), term('H2(g)', 3)],
      products: [term('NH3(g)', 2)],
      unit: 'kJ',
      hint: 'Frumefni í staðalástandi hafa ΔH°f = 0. Það á við bæði N₂ og H₂.',
      explanation: 'ΔH° = [2 × (−45,9)] − [1 × (0) + 3 × (0)] = −91,8 kJ',
    },
    {
      id: 3,
      title: 'Niðurbrot kalsíumkarbónats',
      description: 'Reiknaðu ΔH° fyrir niðurbrot kalsíumkarbónats.',
      type: 'calculate',
      equation: 'CaCO₃(s) → CaO(s) + CO₂(g)',
      reactants: [term('CaCO3(s)', 1)],
      products: [term('CaO(s)', 1), term('CO2(g)', 1)],
      unit: 'kJ',
      hint: 'Gættu að formerkjunum: að draga frá neikvæða tölu er það sama og að leggja við.',
      explanation: 'ΔH° = [(−634,9) + (−393,51)] − [(−1220,0)] = +191,6 kJ (innvermið)',
    },
    {
      id: 4,
      title: 'Óþekkt myndunarvermi',
      description:
        'Gefið er ΔH° = −566,0 kJ fyrir hvarfið eins og það er skrifað. Finndu ΔH°f fyrir CO(g).',
      type: 'reverse',
      // The book's combustion enthalpy of CO (−283,0 kJ/mól, Staðalbrunavermi á mól in
      // kafli 5, m68727), doubled for the equation as written. The answer is worked back
      // from it and ΔH°f(CO₂), so it is the book's own Hess calculation. This replaced
      // S + O₂ → SO₂, whose ΔH° is ΔH°f(SO₂) and so printed the answer it asked for.
      equation: '2CO(g) + O₂(g) → 2CO₂(g)',
      reactants: [term('CO(g)', 2), term('O2(g)', 1)],
      products: [term('CO2(g)', 2)],
      unknownCompound: 'CO(g)',
      givenDeltaHrxn: CO_COMBUSTION_RXN,
      correctAnswer: oneDecimal((2 * formationEnthalpy('CO2(g)') - CO_COMBUSTION_RXN) / 2),
      unit: 'kJ/mól',
      hint: 'Settu þekktu gildin inn í formúluna og einangraðu óþekkta gildið. Mundu að stuðullinn við CO er 2.',
      explanation:
        '−566,0 = 2 × (−393,51) − [2·ΔH°f(CO) + 0], svo 2·ΔH°f(CO) = −787,02 + 566,0 = −221,0 og ΔH°f(CO) = −110,5 kJ/mól.',
    },
    {
      id: 5,
      title: 'Bruni etanóls',
      description: 'Reiknaðu ΔH° fyrir brennslu etanóls.',
      type: 'calculate',
      equation: 'C₂H₅OH(l) + 3O₂(g) → 2CO₂(g) + 3H₂O(l)',
      reactants: [term('C2H5OH(l)', 1), term('O2(g)', 3)],
      products: [term('CO2(g)', 2), term('H2O(l)', 3)],
      unit: 'kJ',
      hint: 'Mundu að margfalda ΔH°f með stuðlinum.',
      explanation: 'ΔH° = [2 × (−393,51) + 3 × (−285,83)] − [1 × (−277,6) + 3 × (0)] = −1366,9 kJ',
    },
    {
      id: 6,
      title: 'Termít-hvarfið',
      description: 'Reiknaðu ΔH° fyrir termít-hvarfið.',
      type: 'calculate',
      equation: '2Al(s) + Fe₂O₃(s) → Al₂O₃(s) + 2Fe(s)',
      reactants: [term('Al(s)', 2), term('Fe2O3(s)', 1)],
      products: [term('Al2O3(s)', 1), term('Fe(s)', 2)],
      unit: 'kJ',
      hint: 'Al(s) og Fe(s) eru frumefni í staðalástandi, svo að aðeins oxíðin tvö skipta máli.',
      explanation: 'ΔH° = [1 × (−1676) + 2 × (0)] − [2 × (0) + 1 × (−824,2)] = −851,8 kJ',
    },
  ] satisfies ChallengeData[]
).map((c: ChallengeData) => ({
  ...c,
  correctAnswer: c.correctAnswer ?? oneDecimal(calculateDeltaHrxn(c.products, c.reactants)),
}));

/** The six items, for the tests that hold their slips to the data. */
export const LEVEL3_CHALLENGES: readonly Challenge[] = challenges;

/** The relation the level is about, printed one way wherever it stands. */
function Formula() {
  return (
    <>
      ΔH° ={' '}
      <span className="whitespace-nowrap">
        <Notation>{'Σ n·ΔH°f(myndefni)'}</Notation>
      </span>{' '}
      −{' '}
      <span className="whitespace-nowrap">
        <Notation>{'Σ n·ΔH°f(hvarfefni)'}</Notation>
      </span>
    </>
  );
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

/** Where the values come from: the class's formula sheet has another book's, and some differ. */
function FormationSource() {
  return (
    <p className="mt-2 text-xs text-warm-600">
      Heimild: Efnafræði 2e, viðauki G. Á jöfnublaðinu eru sum gildin önnur.
    </p>
  );
}

export function Level3({ onComplete, onBack }: Level3Props) {
  const [showIntro, setShowIntro] = useKept('Level3.showIntro', true);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(challenges.length);
  const { index, answered, done, correctCount, total } = run;
  const [userAnswer, setUserAnswer] = useKept('Level3.userAnswer', '');
  // Said in place of a verdict where the text typed is not a number: no try is used.
  const [invalid, setInvalid] = useKept<string | null>('Level3.invalid', null);
  const [showHint, setShowHint] = useKept('Level3.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level3.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level3.retrying', false);
  const [showTable, setShowTable] = useKept('Level3.showTable', false);
  const [round, setRound] = useKept('Level3.round', 0);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = challenges[index];
  const value = parseStudentNumber(userAnswer.replace(/^−/, '-'));
  // The verdict on screen is the last one for this item: what names the answer may show.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the teaching page, the items, the result, a new run) starts at the top
  // with the section's name focused. Each new item brings the card's top back and focuses
  // its title.
  useScreenTop(done ? 'done' : showIntro ? 'intro' : `play-${round}`, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const answerRowRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the answer row through Næsta if it fits, else the verdict at the top;
  // focus moves to the verdict, never to Næsta (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [answerRowRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the field, which still holds
  // what was typed.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [answerRowRef.current],
      focus: fieldRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row and pushes Athuga down: keep the answer row, the
  // hint and the button on screen together, and focus the hint (its button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [answerRowRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );
  // Each item, on a phone: the page moves just far enough to show Athuga with the whole
  // card above it when that fits. When it does not, the card stays at its top: the equation
  // and the sums are read before anything is typed.
  useEffect(() => {
    if (!done && !showIntro) revealSpan(checkRef.current, [cardRef.current]);
  }, [round, done, showIntro, index, cardRef]);

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it, nor Enter in the field, where
  // focus goes after "Reyna aftur". What was typed stays for the second try, so the screen
  // drops a check within 400 ms of "Reyna aftur" itself: it would spend that try unchanged.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (answered || userAnswer.trim() === '') return;
    // Text that is not a number is asked for again, not marked wrong.
    if (!Number.isFinite(value)) {
      setInvalid(`Skrifaðu svarið sem tölu í ${challenge.unit}, t.d. −123,4.`);
      return;
    }
    setInvalid(null);
    run.check(checkAnswerTolerance(value, challenge.correctAnswer));
  });
  const handleRetry = () => {
    afterRetry.mark();
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setUserAnswer('');
    setInvalid(null);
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

  const keyText = `${printDecimal(challenge.correctAnswer)} ${challenge.unit}`;
  /** The reason under the verdict. The first wrong one says what is wrong, not the answer. */
  const reason = (): string => {
    const worked = challenge.explanation;
    if (run.isRight) return worked;
    const slip = formationSlip(challenge, value);
    if (!run.showAnswer) return slip ?? formationMethod(challenge);
    const delta = value - challenge.correctAnswer;
    const off = `Þú slóst inn ${userAnswer.trim().replace(/^-/, '−')}. Munurinn er ${delta > 0 ? '+' : ''}${printDecimal(
      delta,
      1
    )} ${challenge.unit} (leyfilegt frávik: ±${printDecimal(
      answerTolerance(challenge.correctAnswer),
      1
    )} ${challenge.unit}).`;
    return [`Rétt svar: ${keyText}`, slip, off, worked].filter(Boolean).join('\n');
  };

  // Calculate products sum for display
  const productsSum = challenge.products.reduce((sum, p) => sum + p.coefficient * p.deltaHf, 0);

  // Calculate reactants sum for display
  const reactantsSum = challenge.reactants.reduce((sum, r) => sum + r.coefficient * r.deltaHf, 0);

  // A "reverse" challenge asks for one compound's ΔH°f, so its value is the answer: the
  // table and the worked sums show "?" in its place until the last verdict. They used
  // to print it outright — challenge 4's table read SO₂(g) −296,8 under "find ΔH°f(SO₂)".
  const isHidden = (formula: string) =>
    !settled && challenge.type === 'reverse' && formula === challenge.unknownCompound;
  // Both totals wait for the last verdict too, on every challenge (decisions item 75). With
  // them on screen ΔH° was one subtraction away; the terms stay, so the student still
  // does the adding up that the level is named for. A first wrong try leaves them hidden.
  const productsHidden = !settled || challenge.products.some((p) => isHidden(p.formula));
  const reactantsHidden = !settled || challenge.reactants.some((r) => isHidden(r.formula));

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 space-y-5 mb-4 phone:space-y-3 phone:mb-3">
            <h2 className="text-xl font-bold text-warm-800">ΔH reiknað úr myndunarvermi</h2>

            <InfoBox level={3} heading={<Notation>{'Myndunarvermi, ΔH°f'}</Notation>}>
              <p>
                <Notation>
                  {
                    'ΔH°f er ΔH þegar 1 mól af efni myndast úr frumefnunum í staðalástandi. Það stendur í töflu fyrir hvert efni. Hringurinn ° merkir staðalástand, 25 °C og 1 atm (einnar loftþyngdar þrýsting), og litla f stendur fyrir myndun (formation á ensku).'
                  }
                </Notation>
              </p>
              <p className="mt-2">
                <Notation>
                  {
                    'Frumefni í sínu stöðugasta formi, til dæmis O₂ og grafít, hafa ΔH°f = 0. Það þarf ekkert að gera til að mynda þau úr sjálfum sér.'
                  }
                </Notation>
              </p>
              <FormationSource />
            </InfoBox>

            <InfoBox level={3} heading="Formúlan">
              <p>
                Leiðin skiptir ekki máli. Þess vegna má hugsa sér að hvarfefnin brotni fyrst niður í
                frumefni og að myndefnin myndist svo úr þeim. Vermibreytingin er þá summa
                myndefnanna mínus summa hvarfefnanna:
              </p>
              <p className="my-3 text-center text-base font-semibold text-warm-900">
                <Formula />
              </p>
              <p>
                Σ merkir að leggja saman öll myndefnin (eða öll hvarfefnin) og n er stuðull efnisins
                í jöfnunni. ΔH° er í kJ fyrir jöfnuna eins og hún er skrifuð.
              </p>
            </InfoBox>

            <InfoBox level={3} heading="Dæmi: CH₄ + 2O₂ → CO₂ + 2H₂O">
              <p className="mb-2">
                <Notation>
                  {'Taflan gefur ΔH°f í kJ/mól: CH₄ −75, CO₂ −394, H₂O −286 og O₂ 0.'}
                </Notation>
              </p>
              <p className="text-warm-800">
                ΔH° = <span className="whitespace-nowrap">[1 × (−394) + 2 × (−286)]</span> −{' '}
                <span className="whitespace-nowrap">[1 × (−75) + 2 × 0]</span>
              </p>
              <p className="text-warm-800">
                ΔH° = −966 − (−75) = <strong>−891 kJ</strong>
              </p>
            </InfoBox>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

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

  const termLine = (term: { formula: string; coefficient: number; deltaHf: number }, i: number) =>
    isHidden(term.formula) ? (
      <div key={i} className="flex items-center gap-2">
        <span className="min-w-0">
          {term.coefficient} × <Notation>{`ΔH°f(${toSubscripts(term.formula)})`}</Notation> ={' '}
        </span>
        <span className="shrink-0 whitespace-nowrap font-bold text-warm-800">? kJ</span>
      </div>
    ) : (
      <div key={i} className="flex items-center gap-2">
        <span className="min-w-0">
          {term.coefficient} × <Notation>{`ΔH°f(${toSubscripts(term.formula)})`}</Notation> ={' '}
          {term.coefficient} × ({printDecimal(term.deltaHf)}) ={' '}
        </span>
        <span className="shrink-0 whitespace-nowrap font-bold">
          {printDecimal(term.coefficient * term.deltaHf, 1)} kJ
        </span>
      </div>
    );

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop: the equation, the table and the sums | the answer, the verdict and the
            action row, so the row is on screen with what it is worked from. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide ? 'grid grid-cols-2 gap-6 items-start' : ''
          }`}
        >
          <div>
            <h2
              ref={titleRef}
              data-item-start
              className="text-xl font-bold text-warm-800 mb-2 phone:text-lg phone:mb-1"
            >
              {challenge.title}
            </h2>
            <p className="text-warm-600 mb-4 phone:mb-3">
              <Notation>{challenge.description}</Notation>
            </p>

            {/* Chemical equation display */}
            <div className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-2 phone:mb-3">
              <div className="text-center font-mono text-lg sm:text-xl">{challenge.equation}</div>
            </div>

            {/* Toggle formation enthalpy table */}
            <button
              type="button"
              onClick={() => setShowTable(!showTable)}
              className="mb-4 text-kvenno-orange-700 hover:text-kvenno-orange-800 underline text-sm pointer-coarse:py-3 pointer-coarse:-mt-3 pointer-coarse:mb-1"
            >
              {showTable ? 'Fela töfluna' : 'Sýna töflu yfir myndunarvermi'}
            </button>

            {/* Formation enthalpy table */}
            {showTable && (
              <div className="bg-warm-50 p-4 rounded-xl mb-4 md:max-h-64 md:overflow-y-auto phone:p-3 phone:mb-3">
                <h3 className="font-bold text-warm-700 mb-3 phone:mb-2">
                  <Notation>{'Myndunarvermi, ΔH°f, í kJ/mól'}</Notation>
                </h3>
                {/* On a phone each compound is one line: formula, name, value.
                    Below 340 px that line is too narrow for the longer names
                    (Koldíoxíð (fljótandi)) and the name broke mid-word, so there
                    the row wraps instead: the name never shrinks below its
                    longest word and the value drops to its own line. The `!` is
                    needed because `phone:min-w-0` comes later in the stylesheet. */}
                <div
                  className={`grid grid-cols-1 min-[400px]:grid-cols-2 gap-2 text-sm phone:grid-cols-1 phone:gap-1 phone-land:grid-cols-2 ${
                    wide ? '' : 'md:grid-cols-3'
                  }`}
                >
                  {Object.entries(FORMATION_ENTHALPIES)
                    .filter(
                      ([formula]) =>
                        challenge.reactants.some((r) => r.formula === formula) ||
                        challenge.products.some((p) => p.formula === formula)
                    )
                    .map(([formula, { value: deltaHf, name }]) => (
                      <div
                        key={formula}
                        className="bg-white p-2 rounded border border-warm-200 phone:flex phone:items-baseline phone:gap-2 phone:px-2 phone:py-1 max-[339.98px]:flex-wrap max-[339.98px]:gap-y-0"
                      >
                        <div className="font-mono font-bold phone:shrink-0">
                          {toSubscripts(formula)}
                        </div>
                        <div className="text-warm-600 text-xs phone:flex-1 phone:min-w-0 max-[339.98px]:min-w-min!">
                          {name}
                        </div>
                        <div className="font-bold text-warm-800 phone:shrink-0 phone:whitespace-nowrap">
                          {isHidden(formula) ? '?' : printDecimal(deltaHf)} kJ/mól
                        </div>
                      </div>
                    ))}
                </div>
                <FormationSource />
              </div>
            )}

            {/* Calculation workspace */}
            <div className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3">
              <h3 className="font-bold text-warm-700 mb-3 phone:mb-2">Útreikningur</h3>

              {/* Formula reminder */}
              <div className="bg-white p-3 rounded-lg border border-warm-200 mb-4 phone:p-2 phone:mb-2">
                <p className="text-sm text-center font-semibold text-warm-800">
                  <Formula />
                </p>
              </div>

              {/* Products calculation */}
              <div className="mb-4 phone:mb-2">
                <div className="font-semibold text-warm-800 mb-2 phone:mb-1">Myndefni:</div>
                <div className="space-y-1 text-sm font-mono">
                  {challenge.products.map(termLine)}
                  <div className="border-t border-warm-300 pt-1 font-bold">
                    Samtals myndefni: {productsHidden ? '?' : printDecimal(productsSum, 1)} kJ
                  </div>
                </div>
              </div>

              {/* Reactants calculation */}
              <div>
                <div className="font-semibold text-warm-800 mb-2 phone:mb-1">Hvarfefni:</div>
                <div className="space-y-1 text-sm font-mono">
                  {challenge.reactants.map(termLine)}
                  <div className="border-t border-warm-300 pt-1 font-bold">
                    Samtals hvarfefni: {reactantsHidden ? '?' : printDecimal(reactantsSum, 1)} kJ
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            {/* The answer. What was typed stays in the field for the second try. */}
            <div ref={answerRowRef} className="mb-4 phone:mb-3">
              <label
                htmlFor="hess-l3-answer"
                className="block text-sm font-medium text-warm-700 mb-2 phone:mb-1"
              >
                {challenge.type === 'reverse'
                  ? `ΔH°f(${toSubscripts(challenge.unknownCompound ?? '')}) = `
                  : 'ΔH° = '}
              </label>
              <div className="flex gap-2 phone:gap-1.5">
                <input
                  ref={fieldRef}
                  id="hess-l3-answer"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (!isEnterPress(e)) return;
                    e.preventDefault();
                    handleCheck();
                  }}
                  enterKeyHint="done"
                  className="flex-1 min-w-0 p-3 phone:px-2 border-2 border-warm-300 rounded-xl focus:border-kvenno-orange focus:outline-none text-lg font-mono disabled:bg-warm-100"
                  placeholder="Sláðu inn svar..."
                  disabled={answered}
                />
                {/* The decimal keypad has no minus key on an iPhone, and five of the six answers
                    here are negative. Touch screens only; a desktop keyboard has one. */}
                <button
                  type="button"
                  onClick={() => setUserAnswer(toggleSign(userAnswer))}
                  disabled={answered}
                  aria-label="Skipta um formerki"
                  className="hidden h-11 w-11 shrink-0 self-center items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-50 pointer-coarse:inline-flex"
                >
                  ±
                </button>
                <span className="flex items-center text-warm-600 font-mono">{challenge.unit}</span>
              </div>
            </div>

            {!answered && invalid && (
              <p role="alert" className="mb-4 text-sm font-semibold text-amber-800 phone:mb-3">
                {invalid}
              </p>
            )}

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">
                  <Notation>{challenge.hint}</Notation>
                </span>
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
                canCheck={userAnswer.trim() !== ''}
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
                `Rétt!` or `Rangt` itself. A first wrong try is told the step that was missed;
                the answer and its working come with the last verdict. */}
            {answered && (
              <div
                ref={verdictRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  explanationView={<Notation>{reason()}</Notation>}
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
          </div>
        </div>

        {/* Key concepts reminder */}
        <div className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3">
          <h3 className="font-bold text-warm-700 mb-2">Lykilatriði</h3>
          <ul className="text-sm text-warm-600 space-y-1">
            <li>
              <Notation>{'• Frumefni í staðalástandi hafa ΔH°f = 0.'}</Notation>
            </li>
            <li>
              <Notation>
                {'• Neikvætt ΔH°f: efnið er orkulægra en frumefnin sem það myndast úr.'}
              </Notation>
            </li>
            <li>
              <Notation>{'• Hvert ΔH°f er margfaldað með stuðli efnisins í jöfnunni, n.'}</Notation>
            </li>
            <li>• Σ merkir að leggja saman.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
