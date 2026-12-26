import { useEffect, useRef, useState, type ReactNode } from 'react';

import {
  FeedbackPanel,
  HintButton,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  ResultScreen,
  SectionBar,
  usePracticeRun,
  type PracticeRun,
} from '@shared/components';
import type { TieredHints } from '@shared/types';
import {
  focusTarget,
  formatDecimal,
  revealSpan,
  useArmedAfter,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { Beaker } from './Beaker';
import { StyrkurPicture } from './StyrkurPicture';

// Types for Level 1
interface Challenge {
  id: number;
  type: 'dilution' | 'buildSolution' | 'concentrationMatch';
  title: string;
  description: string;
  targetConcentration: number;
  tolerance: number; // percentage tolerance for answer
  initialState: {
    molecules: number;
    volumeML: number;
    molecules2?: number;
    volumeML2?: number;
  };
  constraints: {
    minVolume: number;
    maxVolume: number;
    minMolecules: number;
    maxMolecules: number;
    canChangeMolecules: boolean;
    canChangeVolume: boolean;
  };
  hints: TieredHints;
  conceptMessage: string;
}

const CHALLENGES: Challenge[] = [
  // Challenge 1: Simple dilution - understand inverse relationship
  {
    id: 1,
    type: 'dilution',
    title: 'Þynning: skilja vensl',
    description: 'Bættu við vatni til að ná markmiðsstyrk. Fylgstu með hvernig eindir dreifast.',
    targetConcentration: 2.0,
    tolerance: 5,
    initialState: { molecules: 50, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 500,
      minMolecules: 50,
      maxMolecules: 50, // Can't change molecules in dilution!
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hints: {
      topic: 'Þetta snýst um þynningu og hvernig styrkur breytist með rúmmáli.',
      strategy: 'Þegar þú bætir við vatni, dreifast eindir á stærra svæði.',
      method:
        'Mólstyrkur = mól / L, og hver eind táknar 0,01 mól. Finndu rúmmálið sem gefur 2,0 M.',
      solution: '50 eindir × 0,01 = 0,5 mól. 0,5 mól / 2,0 M = 0,25 L = 250 mL',
    },
    conceptMessage: 'Mólstyrkur = mól / L',
  },
  // Challenge 2: Build concentration from scratch
  {
    id: 2,
    type: 'buildSolution',
    title: 'Byggja lausn',
    description: 'Bættu við eindum og stilltu rúmmál til að ná 1,5 M styrk.',
    targetConcentration: 1.5,
    tolerance: 5,
    initialState: { molecules: 20, volumeML: 200 },
    constraints: {
      minVolume: 100,
      maxVolume: 400,
      minMolecules: 10,
      maxMolecules: 100,
      canChangeMolecules: true,
      canChangeVolume: true,
    },
    hints: {
      topic: 'Þetta snýst um að búa til lausn með ákveðnum styrk.',
      strategy: 'Þú getur breytt bæði eindum og rúmmáli til að ná markmiði.',
      method:
        'Mól = eindir × 0,01, og mólstyrkur = mól / rúmmál í lítrum. Prófaðu mismunandi samsetningar.',
      solution: 'Til dæmis: 30 eindir í 200 mL gefur 0,3 mól / 0,2 L = 1,5 M',
    },
    conceptMessage: 'Meira af eindum í sama rúmmáli = hærri styrkur',
  },
  // Challenge 3: More dilution practice
  {
    id: 3,
    type: 'dilution',
    title: 'Nákvæm þynning',
    description: 'Þú ert með sterka lausn. Þynntu hana niður í 0,8 M.',
    targetConcentration: 0.8,
    tolerance: 5,
    initialState: { molecules: 40, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 600,
      minMolecules: 40,
      maxMolecules: 40,
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hints: {
      topic: 'Þetta snýst um þynningu sterkrar lausnar.',
      strategy: 'Eindir haldast óbreyttar. Aðeins rúmmálið breytist!',
      method: 'Mól = eindir × 0,01, og mólstyrkur = mól / rúmmál í lítrum. Einangraðu rúmmálið.',
      solution: '40 × 0,01 = 0,4 mól. 0,4 mól / 0,8 M = 0,5 L = 500 mL',
    },
    conceptMessage: 'Við þynningu: eindir haldast, styrkur minnkar',
  },
  // Challenge 4: Concentration matching with molecules
  {
    id: 4,
    type: 'concentrationMatch',
    title: 'Styrkjamöt',
    description: 'Breyttu fjölda einda til að ná 3,0 M styrk í 150 mL.',
    targetConcentration: 3.0,
    tolerance: 5,
    initialState: { molecules: 30, volumeML: 150 },
    constraints: {
      minVolume: 150,
      maxVolume: 150, // Fixed volume
      minMolecules: 10,
      maxMolecules: 100,
      canChangeMolecules: true,
      canChangeVolume: false,
    },
    hints: {
      topic: 'Þetta snýst um að stilla fjölda einda til að ná ákveðnum styrk.',
      strategy: 'Rúmmálið er fast. Þú þarft að finna réttan fjölda einda.',
      method: 'eindir = Styrkur × rúmmál í lítrum / 0,01',
      solution: '3,0 M × 0,15 L = 0,45 mól. 0,45 / 0,01 = 45 eindir',
    },
    conceptMessage: 'Fleiri eindir í sama rúmmáli = hærri styrkur',
  },
  // Challenge 5: Advanced dilution
  {
    id: 5,
    type: 'dilution',
    title: 'Þrefalt þynnt',
    description: 'Þynntu 5 M lausnina niður í einn þriðja af upphaflega styrknum.',
    targetConcentration: 1.67,
    tolerance: 5,
    initialState: { molecules: 50, volumeML: 100 },
    constraints: {
      minVolume: 100,
      maxVolume: 500,
      minMolecules: 50,
      maxMolecules: 50,
      canChangeMolecules: false,
      canChangeVolume: true,
    },
    hints: {
      topic: 'Þetta snýst um hlutfallslega þynningu.',
      strategy: 'Til að þynna í þriðjung þarftu þrefalt meira rúmmál!',
      method: 'Upphaflegt: 5 M í 100 mL. Markmiðsstyrkur er ~1,67 M (þriðjungur).',
      solution: 'Þrefalda rúmmálið: 100 mL × 3 = 300 mL gefur ~1,67 M',
    },
    conceptMessage: 'Mólstyrkur × rúmmál = fasti (mól uppleysta efnisins)',
  },
  // Challenge 6: Build specific concentration
  {
    id: 6,
    type: 'buildSolution',
    title: 'Sérsmíðuð lausn',
    description: 'Búðu til nákvæmlega 2,5 M lausn með því að stilla bæði eindir og rúmmál.',
    targetConcentration: 2.5,
    tolerance: 3,
    initialState: { molecules: 25, volumeML: 200 },
    constraints: {
      minVolume: 50,
      maxVolume: 500,
      minMolecules: 10,
      maxMolecules: 150,
      canChangeMolecules: true,
      canChangeVolume: true,
    },
    hints: {
      topic: 'Þetta snýst um að búa til nákvæman styrk með tveimur breytum.',
      strategy: 'Margar samsetningar virka! Finndu eina þar sem niðurstaðan er 2,5 M.',
      method:
        'Mól = eindir × 0,01, og mólstyrkur = mól / rúmmál í lítrum. Prófaðu auðveldar tölur.',
      solution: 'Til dæmis: 50 eindir í 200 mL: 0,5 mól / 0,2 L = 2,5 M',
    },
    conceptMessage: 'Sami styrkur getur orðið með mismunandi magni',
  },
];

// Concentration indicator with color feedback
function ConcentrationIndicator({
  current,
  target,
  tolerance,
  compact = false,
}: {
  current: number;
  target: number;
  tolerance: number;
  /** The phone's tighter spacing at any width: a laptop has the height of a phone to spare. */
  compact?: boolean;
}) {
  const difference = Math.abs(current - target);
  const percentOff = (difference / target) * 100;
  const isCorrect = percentOff <= tolerance;
  const isClose = percentOff <= tolerance * 2;

  let bgColor: string;
  let textColor: string;
  let indicator: string;

  if (isCorrect) {
    bgColor = 'bg-green-100 border-green-400';
    textColor = 'text-green-700';
    indicator = '✓';
  } else if (isClose) {
    bgColor = 'bg-yellow-100 border-yellow-400';
    textColor = 'text-yellow-700';
    indicator = current < target ? '↑' : '↓';
  } else {
    bgColor = 'bg-red-50 border-red-300';
    textColor = 'text-red-700';
    indicator = current < target ? '↑↑' : '↓↓';
  }

  return (
    <div
      data-concentration-indicator
      className={`${compact ? 'p-3' : 'p-4'} phone:p-3 rounded-xl border-2 ${bgColor} transition-all duration-300`}
    >
      <div className="text-center">
        <div className={`text-sm text-warm-600 ${compact ? '' : 'mb-1'} phone:mb-0`}>
          Núverandi styrkur
        </div>
        <div
          className={`${compact ? 'text-2xl' : 'text-3xl'} phone:text-2xl font-bold ${textColor}`}
        >
          {formatDecimal(current, 2)} M {indicator}
        </div>
        <div className={`text-sm text-warm-500 ${compact ? '' : 'mt-1'}`}>
          Markmið: {formatDecimal(target, 2)} M (±{tolerance}%)
        </div>
      </div>

      {/* Visual bar comparison */}
      <div
        className={`${compact ? 'mt-2 h-3' : 'mt-3 h-4'} phone:mt-2 relative phone:h-3 bg-warm-200 rounded-full overflow-hidden`}
      >
        <div
          className="absolute h-full bg-warm-400 opacity-50"
          style={{
            left: `${Math.max(0, (target / (target * 2)) * 100 - 5)}%`,
            width: '10%',
          }}
        />
        <div
          className={`absolute h-full transition-all duration-300 ${isCorrect ? 'bg-green-500' : isClose ? 'bg-yellow-500' : 'bg-orange-500'}`}
          style={{
            width: `${Math.min(100, (current / (target * 2)) * 100)}%`,
          }}
        />
      </div>
    </div>
  );
}

interface Level1Props {
  onComplete: () => void;
  onBack: () => void;
}

const TITLE = 'Stig 1: Hugtök';

/** Moles one drawn particle stands for. */
const MOL_PER_PARTICLE = 0.01;

const molarity = (molecules: number, volumeML: number) =>
  (molecules * MOL_PER_PARTICLE) / (volumeML / 1000);

const PREDICTION_OPTIONS = [
  { id: 'increase', label: 'Eykst' },
  { id: 'decrease', label: 'Minnkar' },
  { id: 'unchanged', label: 'Óbreytt' },
];

interface Prediction {
  question: string;
  outcome: 'increase' | 'decrease' | 'unchanged';
  explanation: string;
  /** The challenge's own beaker, before and after the change the question names. */
  /** `name` is the change in few words, under its beaker in the picture. */
  rows: { name: string; label: string; molecules: number; volumeML: number }[];
}

/**
 * What each challenge asks the student to predict before the beaker opens, and
 * the numbers that answer it: the challenge's starting beaker, then the same
 * beaker after the change the question names.
 */
function predictionFor(challenge: Challenge): Prediction {
  const { molecules, volumeML } = challenge.initialState;
  const before = { name: 'Fyrir', label: 'Fyrir', molecules, volumeML };
  if (challenge.type === 'dilution') {
    return {
      question: 'Ef þú bætir við vatni (eykur rúmmál), hvað gerist við styrkinn?',
      outcome: 'decrease',
      explanation: 'Þegar þú bætir við vatni, dreifast eindir á stærra svæði og styrkur minnkar.',
      rows: [
        before,
        {
          name: 'Tvöfalt rúmmál',
          label: 'Tvöfalt rúmmál',
          molecules,
          volumeML: volumeML * 2,
        },
      ],
    };
  }
  if (challenge.type === 'concentrationMatch') {
    return {
      question: 'Ef þú bætir við fleiri eindum í sama rúmmáli, hvað gerist við styrkinn?',
      outcome: 'increase',
      explanation: 'Fleiri eindir í sama rúmmáli þýðir hærri styrk.',
      rows: [
        before,
        {
          name: '10 fleiri eindir',
          label: '10 eindum bætt við',
          molecules: molecules + 10,
          volumeML,
        },
      ],
    };
  }
  // buildSolution. The question has to be one that "Eykst / Minnkar /
  // Óbreytt" answers: it used to ask what the student could do to raise the
  // concentration, which none of the three options is.
  return {
    question: 'Ef þú bætir við eindum eða minnkar rúmmálið, hvað gerist við styrkinn?',
    outcome: 'increase',
    explanation: 'Þú getur bætt við eindum eða minnkað rúmmálið til að auka styrk.',
    rows: [
      before,
      {
        name: '10 fleiri eindir',
        label: '10 eindum bætt við',
        molecules: molecules + 10,
        volumeML,
      },
      { name: 'Hálft rúmmál', label: 'Hálft rúmmál', molecules, volumeML: volumeML / 2 },
    ],
  };
}

/** The colour of a challenge's solution, the same in its prediction and on its bench. */
const liquidOf = (challenge: Challenge) => (challenge.type === 'dilution' ? '#f97316' : '#3b82f6');

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';
/* At its limit a button is `aria-disabled`, not `disabled`: a button that switches
   itself off under the finger drops keyboard focus to the page. */
const STEP =
  'rounded-lg bg-warm-200 font-bold text-warm-800 transition-colors hover:bg-warm-300 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40';

/**
 * Stig 1 — six beakers to bring to a target concentration, with no
 * calculating (`docs/game-ux-standard.md`).
 *
 * It opens on a short teaching page: what an "eind" stands for. Each challenge
 * is then two steps. A prediction (`PredictionStep`): what will the change do
 * to the concentration? It is shown on the challenge's own beaker, and never
 * counted. Then the beaker itself: the student changes particles and volume
 * and presses `Athuga`. A miss says which way the concentration is off and
 * leaves the beaker live, so there is no `Reyna aftur`; `Næsta` comes only
 * with the right concentration.
 *
 * The level cannot end wrong, so it reports completion and its result screen
 * says `Lokið`, not a count (decision 58 (b)).
 */
export function Level1({ onComplete, onBack }: Level1Props) {
  const [phase, setPhase] = useState<'intro' | 'predict' | 'bench'>('intro');
  // The run keeps the place and the action row's words. Only a right beaker is
  // ever committed to it, so its count is not a result and is not shown.
  const run = usePracticeRun(CHALLENGES.length);
  const { index, done, total } = run;
  const challenge = CHALLENGES[Math.min(index, CHALLENGES.length - 1)];

  // Each step replaces the screen: it opens at its heading.
  useScreenTop(done ? 'done' : `${phase}:${index}`, { anyWidth: true });
  // The second tap of a double tap on the menu card must not press `Byrja`.
  const armed = useArmedAfter(400);

  // Completion is recorded as the result opens; there is no button to finish.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current();
  }, [done]);

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl">
        <SectionBar title={TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <p className="mb-4 text-warm-700 phone:mb-3">Skildu hugtökin, engir útreikningar!</p>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 phone:p-3">
            <h2 className="mb-2 font-semibold text-blue-900">Um einingar í þessu verkefni</h2>
            <ul className="space-y-1 text-sm text-blue-900">
              <li>
                Í þessu stigi notum við <strong>&laquo;eindir&raquo;</strong> sem abstrakta einingu
                &mdash; hver eind táknar 0,01 mól.
              </li>
              <li>Á stigi 3 notum við raunverulegar einingar: grömm, mól og mólmassa.</li>
              <li>
                Hugmyndin er sú sama: <strong>styrkur = magn efnis &divide; rúmmál lausnar</strong>.
              </li>
            </ul>
          </div>
        </div>
        <button type="button" onClick={armed(() => setPhase('predict'))} className={ORANGE}>
          Byrja
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={TITLE}
        onMenu={onBack}
        onAgain={() => {
          run.restart();
          setPhase('predict');
        }}
      >
        <ul className="space-y-1 text-left">
          <li>Mólstyrkur = mól uppleysta efnisins deilt með rúmmáli lausnarinnar í lítrum</li>
          <li>Þynning: eindir haldast, rúmmál eykst → styrkur minnkar</li>
          <li>Fleiri eindir í sama rúmmáli = hærri styrkur</li>
          <li>Styrkur og rúmmál hafa öfug tengsl við þynningu</li>
        </ul>
      </ResultScreen>
    );
  }

  const bar = <SectionBar title={TITLE} onBack={onBack} position={{ current: index + 1, total }} />;
  const task = (
    <div className="rounded-lg bg-warm-50 px-3 py-2">
      <p className="text-sm font-semibold text-warm-500">{challenge.title}</p>
      <p className="mt-1 text-warm-800">{challenge.description}</p>
    </div>
  );

  if (phase === 'predict') {
    const prediction = predictionFor(challenge);
    return (
      <div>
        <div className="mx-auto max-w-4xl">{bar}</div>
        <PredictionStep
          key={index}
          setup={(revealed) => (
            <>
              <div className="mb-2 phone:sr-only">{task}</div>
              <StyrkurPicture
                beakers={prediction.rows.map((row) => ({
                  ...row,
                  molarity: molarity(row.molecules, row.volumeML),
                }))}
                color={liquidOf(challenge)}
                revealed={revealed}
              />
            </>
          )}
          question={prediction.question}
          options={PREDICTION_OPTIONS}
          outcome={prediction.outcome}
          explanation={prediction.explanation}
          onDone={() => setPhase('bench')}
        >
          <table className="w-full text-sm">
            <caption className="sr-only">Styrkurinn fyrir og eftir</caption>
            <thead>
              <tr className="border-b border-warm-200 text-left text-warm-600">
                <td />
                <th scope="col" className="py-1 pr-2 text-right font-normal">
                  Eindir
                </th>
                <th scope="col" className="py-1 pr-2 text-right font-normal">
                  Rúmmál
                </th>
                <th scope="col" className="py-1 text-right font-normal">
                  Styrkur
                </th>
              </tr>
            </thead>
            <tbody>
              {prediction.rows.map((row) => (
                <tr key={row.label} className="border-b border-warm-100 last:border-0">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-warm-700">
                    {row.label}
                  </th>
                  <td className="py-1 pr-2 text-right font-mono text-warm-900">{row.molecules}</td>
                  <td className="whitespace-nowrap py-1 pr-2 text-right font-mono text-warm-900">
                    {row.volumeML} mL
                  </td>
                  <td className="whitespace-nowrap py-1 text-right font-mono font-bold text-warm-900">
                    {formatDecimal(molarity(row.molecules, row.volumeML), 2)} M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PredictionStep>
      </div>
    );
  }

  return (
    <Bench
      key={index}
      bar={bar}
      task={task}
      challenge={challenge}
      run={run}
      onNext={() => {
        run.next();
        setPhase('predict');
      }}
    />
  );
}

/** One challenge's beaker: change particles and volume until the concentration is the target. */
function Bench({
  bar,
  task,
  challenge,
  run,
  onNext,
}: {
  bar: ReactNode;
  task: ReactNode;
  challenge: Challenge;
  run: PracticeRun;
  onNext: () => void;
}) {
  const { constraints, targetConcentration, tolerance } = challenge;
  const [molecules, setMolecules] = useState(challenge.initialState.molecules);
  const [volumeML, setVolumeML] = useState(challenge.initialState.volumeML);
  const [showHint, setShowHint] = useState(false);
  // Only the right concentration is committed, so a verdict on the run is `Rétt!`.
  const solved = run.answered;
  // A wrong `Athuga` says so, and which way the concentration is off. `missAt`
  // is the concentration it was said about: once the student moves the beaker
  // the message no longer describes it, so it goes.
  const [missAt, setMissAt] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const wide = useIsWide();

  const current = molarity(molecules, volumeML);
  const isCorrect =
    (Math.abs(current - targetConcentration) / targetConcentration) * 100 <= tolerance;
  const missShown = !solved && missAt !== null && missAt === current && !isCorrect;

  // Opening the hint removes the button that opened it, so focus moves to the
  // hint itself, and a phone keeps `Athuga` on screen with it.
  useEffect(() => {
    if (!showHint) return;
    const id = requestAnimationFrame(() => {
      const actions = cardRef.current?.querySelector<HTMLElement>('[data-practice-actions]');
      revealSpan(actions ?? null, [hintRef.current]);
      focusTarget(hintRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [showHint]);

  const changeMolecules = (delta: number) => {
    if (solved || !constraints.canChangeMolecules) return;
    setMolecules((prev) =>
      Math.max(constraints.minMolecules, Math.min(constraints.maxMolecules, prev + delta))
    );
  };
  const changeVolume = (value: number) => {
    if (solved || !constraints.canChangeVolume) return;
    setVolumeML(Math.max(constraints.minVolume, Math.min(constraints.maxVolume, value)));
  };

  const check = () => {
    if (isCorrect) run.check(true);
    else setMissAt(current);
  };

  // What is held fixed in this challenge, and the calculation the readout
  // stands for, live. Under the controls on a phone; on a laptop beside the
  // beaker, so the controls and `Athuga` fit the screen with a hint open.
  const facts = (
    <>
      {!constraints.canChangeMolecules && (
        <div className="rounded-lg bg-warm-100 p-2 text-center text-sm text-warm-600">
          Eindir eru fastar við {molecules} (þetta er þynning)
        </div>
      )}
      {!constraints.canChangeVolume && (
        <div className="rounded-lg bg-warm-100 p-2 text-center text-sm text-warm-600">
          Rúmmál er fast við {volumeML} mL
        </div>
      )}
      <div className="rounded-lg bg-warm-50 p-2 text-center">
        <div className="mb-1 text-xs text-warm-500">
          Mólstyrkur = mól ÷ L · hver eind = 0,01 mól
        </div>
        <div className="font-mono text-sm text-warm-700">
          {molecules} × 0,01 mól ÷ {formatDecimal(volumeML / 1000, 3)} L ={' '}
          <span className="whitespace-nowrap font-bold text-blue-700">
            {formatDecimal(current, 2)} M
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
      {bar}
      <div ref={cardRef} className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <PracticeFrame
          itemKey={String(challenge.id)}
          answered={solved || missShown}
          prompt={
            <>
              {task}
              <div className={wide ? 'mt-3 flex items-center gap-4 pl-4' : 'mt-3 phone:mt-2'}>
                <div className="shrink-0">
                  <Beaker
                    volume={volumeML}
                    maxVolume={constraints.maxVolume}
                    concentration={current}
                    color={liquidOf(challenge)}
                    label={`${molecules} eindir\n${volumeML} mL\n${formatDecimal(current, 2)} M`}
                    compact={wide}
                    caption={!wide}
                  />
                </div>
                {wide && (
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-center text-sm font-semibold text-warm-700">
                      {molecules} eindir · {volumeML} mL · {formatDecimal(current, 2)} M
                    </p>
                    {facts}
                  </div>
                )}
              </div>
            </>
          }
          control={
            <div className="space-y-3 phone:space-y-2">
              <ConcentrationIndicator
                current={current}
                target={targetConcentration}
                tolerance={tolerance}
                compact={wide}
              />

              {constraints.canChangeMolecules && (
                <div
                  className={`rounded-xl bg-warm-50 p-3 phone:p-2 ${
                    wide ? 'flex items-center justify-between gap-3' : ''
                  }`}
                >
                  <div
                    className={`text-sm font-semibold text-warm-700 ${wide ? '' : 'mb-2 phone:mb-1'}`}
                  >
                    Eindir
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => changeMolecules(-10)}
                      disabled={solved}
                      aria-disabled={molecules <= constraints.minMolecules}
                      className={`h-11 w-12 ${STEP}`}
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      onClick={() => changeMolecules(-1)}
                      disabled={solved}
                      aria-disabled={molecules <= constraints.minMolecules}
                      className={`h-11 w-11 ${STEP}`}
                    >
                      -1
                    </button>
                    <span className="w-14 text-center text-2xl font-bold text-warm-900">
                      {molecules}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeMolecules(1)}
                      disabled={solved}
                      aria-disabled={molecules >= constraints.maxMolecules}
                      className={`h-11 w-11 ${STEP}`}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => changeMolecules(10)}
                      disabled={solved}
                      aria-disabled={molecules >= constraints.maxMolecules}
                      className={`h-11 w-12 ${STEP}`}
                    >
                      +10
                    </button>
                  </div>
                </div>
              )}

              {constraints.canChangeVolume && (
                <div className="rounded-xl bg-warm-50 p-3 phone:p-2">
                  <div className="mb-2 text-sm font-semibold text-warm-700 phone:mb-0">
                    Rúmmál (mL)
                  </div>
                  {/* On touch the track itself is 44 px tall, with the thin
                      bar painted as a background stripe. Padding would not
                      do: a drag that starts in a range input's padding does
                      not move the thumb, and a sideways swipe there can
                      become the browser's back gesture. */}
                  <input
                    type="range"
                    min={constraints.minVolume}
                    max={constraints.maxVolume}
                    value={volumeML}
                    disabled={solved}
                    onChange={(e) => changeVolume(parseInt(e.target.value, 10))}
                    aria-label="Rúmmál lausnar í millilítrum"
                    aria-valuetext={`${volumeML} millilítrar af ${constraints.maxVolume}`}
                    className="h-3 w-full cursor-pointer appearance-none rounded-lg bg-blue-200 accent-blue-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-blue-200),var(--color-blue-200))] pointer-coarse:bg-[length:100%_12px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
                  />
                  <div className="mt-1 flex justify-between text-sm text-warm-600">
                    <span>{constraints.minVolume} mL</span>
                    <span className="font-bold text-blue-700">{volumeML} mL</span>
                    <span>{constraints.maxVolume} mL</span>
                  </div>
                </div>
              )}

              {!wide && facts}

              {showHint && !solved && (
                <p
                  ref={hintRef}
                  className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900 phone:p-2"
                >
                  <span className="font-semibold">Vísbending:</span> {challenge.hints.method}
                </p>
              )}
            </div>
          }
          verdict={
            solved ? (
              <FeedbackPanel
                key="right"
                feedback={{
                  isCorrect: true,
                  explanation:
                    challenge.type === 'dilution'
                      ? 'Við þynningu haldast eindir óbreyttar. Meira rúmmál = lægri styrkur!'
                      : 'Mólstyrkur = mól / L. Þú getur breytt fjölda einda og rúmmáli til að ná markmiði!',
                }}
                config={{ showExplanation: true }}
              />
            ) : missShown ? (
              // The readout's arrows already say which way to go, so the
              // message points at them.
              <FeedbackPanel
                key={`miss-${missAt}`}
                feedback={{
                  isCorrect: false,
                  explanation: `Styrkurinn er of ${
                    current < targetConcentration ? 'lágur' : 'hár'
                  }. Fylgstu með örvunum við núverandi styrk: þær sýna í hvaða átt þú átt að fara.`,
                }}
                config={{ showExplanation: true }}
              />
            ) : null
          }
          actions={
            // A miss is not committed: `Athuga` stays, over a beaker that is
            // still live. The right concentration is, and the row then says
            // `Næsta`.
            <PracticeActions
              run={run}
              onCheck={check}
              onRetry={() => {}}
              onNext={onNext}
              secondary={!showHint ? <HintButton onClick={() => setShowHint(true)} /> : undefined}
            />
          }
        />
      </div>
    </div>
  );
}

export default Level1;
