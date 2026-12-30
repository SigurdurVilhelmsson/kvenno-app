import { useMemo } from 'react';

import {
  Ball,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Vessel,
  glare,
  matte,
  metal,
  shadow,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, useArmedAfter, useIsWide, useItemTop, useScreenTop } from '@shared/utils';

import { REACTIONS, type Molecule } from '../data/reactions';
import { checkBalance } from '../utils/balanceChecker';
import { NOT_REDUCED } from '../utils/balanceWords';
import { AtomCounter } from './AtomCounter';
import { EquationEditor } from './EquationEditor';
import { MoleculeTray, MoleculeUnit } from './MoleculeTray';

/**
 * The bottle on the balance. 5,0 g of baking soda (0,0595 mól) gives 0,0595 mól
 * of CO₂, 2,6 g, with vinegar in excess; an open bottle loses that and a closed
 * one loses nothing.
 */
const BEFORE_G = 225.0;
const GAS_G = 2.6;
const grams = (value: number) => `${formatDecimal(value, 1)} g`;

/** Water forming: the equation the bench at the end of Kanna balances. */
const WATER = REACTIONS.find((r) => r.id === 1)!;
const PEROXIDE: Molecule = { formula: 'H₂O₂', elements: { H: 2, O: 2 }, coefficient: 1 };

const BOTTLE = 'M70 26 v22 q-22 10 -22 34 v34 q0 8 8 8 h48 q8 0 8 -8 v-34 q0 -24 -22 -34 v-22';
const DRINK = '#f3d06f';
const BUBBLES = [
  [64, 104, 3],
  [80, 98, 4],
  [95, 108, 3],
] as const;
/** The gas that cannot leave a closed bottle. */
const BUBBLES_HELD = [
  [80, 72, 3],
  [73, 60, 2.5],
] as const;

/** `after` is the bottle once the fizzing has stopped; the other is the bottle as it starts. */
function Bottle({
  reading,
  open,
  after = false,
}: {
  reading: string;
  open: boolean;
  after?: boolean;
}) {
  const when = after ? 'Eftir hvarfið' : 'Fyrir hvarfið';
  const fizz = after;
  return (
    <figure className="mx-auto w-44 phone:w-32">
      <figcaption className="text-center text-xs font-semibold text-warm-600">{when}</figcaption>
      <svg
        viewBox="0 0 160 170"
        className="w-full h-auto"
        role="img"
        aria-label={`Flaska á vog. ${when} sýnir vogin ${reading}.`}
      >
        {/* gas leaving an open bottle */}
        {fizz && open && (
          <g fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round">
            <path d="M74 14 q-6 -6 0 -12" />
            <path d="M86 16 q6 -7 0 -14" />
          </g>
        )}
        <ellipse cx="83" cy="166.5" rx="72" ry="3.5" fill={shadow()} />
        <Vessel
          outline={BOTTLE}
          body={{ x: 48, width: 64 }}
          mouth={{ x: 80, y: 26, rx: 10.5, ry: 2 }}
          level={{ y: 88, x: 80, rx: 31, ry: 3 }}
          bottom={124}
          color={DRINK}
          glareAt={{ x: 53, y: 72, height: 42, width: 3.5 }}
        >
          {fizz &&
            [...BUBBLES, ...(open ? [] : BUBBLES_HELD)].map(([x, y, r]) => (
              <Ball key={y} x={x} y={y} r={r} color="#ffffff" stroke="#9aaab3" />
            ))}
        </Vessel>
        {!open && <rect x="68" y="18" width="24" height="10" rx="2" fill={metal('#57534e')} />}
        {/* balance */}
        <rect x="24" y="124" width="112" height="8" rx="3" fill={metal('#b4bcc2', 'across')} />
        <rect x="14" y="132" width="132" height="34" rx="6" fill={matte('#4b5156')} />
        <rect x="44" y="139" width="72" height="20" rx="3" fill="#e4f3c6" stroke="#2b3033" />
        <rect x="46" y="140.5" width="68" height="5" rx="2" fill={glare()} opacity="0.5" />
        <text
          x="80"
          y="154"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
          fill="#1c1917"
        >
          {reading}
        </text>
      </svg>
    </figure>
  );
}

function Substance({ molecule, name }: { molecule: Molecule; name: string }) {
  return (
    <div className="flex-1 rounded-lg border-2 border-warm-200 bg-warm-50 p-2 text-center">
      <div className="font-mono text-lg font-bold text-warm-800">{molecule.formula}</div>
      <div className="my-1 flex justify-center" aria-hidden="true">
        <MoleculeUnit molecule={molecule} />
      </div>
      <div className="text-sm font-semibold text-warm-700">{name}</div>
    </div>
  );
}

const MASS_OPTIONS = [
  { id: 'minna', label: `Minna en ${grams(BEFORE_G)}` },
  { id: 'sama', label: `Nákvæmlega ${grams(BEFORE_G)}` },
  { id: 'meira', label: `Meira en ${grams(BEFORE_G)}` },
];

const STEPS = 4;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Kanna: what the rest of the game rests on, met before any rule is stated.
 * Two predictions about a bottle on a balance (atoms are not lost, so mass is
 * not), one about changing a formula (a subscript names the substance), and a
 * bench where the first equation is balanced by adding whole units. Nothing is
 * counted here.
 */
export function KannaScreen({ onBack, onComplete }: Props) {
  const [step, setStep] = useKept('KannaScreen.step', 0);
  const done = step >= STEPS;
  const cardRef = useItemTop<HTMLDivElement>(step, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const [rc, setRc] = useKept<number[]>('KannaScreen.rc', () => WATER.reactants.map(() => 1));
  const [pc, setPc] = useKept<number[]>('KannaScreen.pc', () => WATER.products.map(() => 1));
  const balance = useMemo(() => checkBalance(WATER.reactants, WATER.products, rc, pc), [rc, pc]);
  const balanced = balance.isBalanced && balance.isReduced;
  const armed = useArmedAfter(400, `${step}:${balanced}`);

  const wide = useIsWide();

  const advance = () => setStep((n) => n + 1);
  const finish = () => {
    onComplete();
    advance();
  };

  const page = 'min-h-screen bg-gradient-to-b from-amber-50 to-white px-3 py-4 sm:p-4 phone:pt-2';

  if (done) {
    return (
      <div className={`${page} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen title="Kanna" onMenu={onBack}>
            Atóm hverfa ekki í efnahvarfi og formúla efnis breytist ekki. Þess vegna er efnajafna
            stillt með stuðlum.
          </ResultScreen>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      {/* A prediction is as wide as a lab bench on a laptop, and centres itself elsewhere. */}
      <div className="max-w-4xl mx-auto">
        <SectionBar title="Kanna" onBack={onBack} position={{ current: step + 1, total: STEPS }} />
        <div ref={cardRef}>
          {step === 0 && (
            <PredictionStep
              key="open"
              setup={
                <>
                  <p className="text-sm text-warm-700">
                    Í opna flösku á vog eru sett 100 mL af ediki og {formatDecimal(5.0, 1)} g af
                    matarsóda. Efnin freyða og gas myndast.
                  </p>
                  <Bottle reading={grams(BEFORE_G)} open />
                </>
              }
              question="Hvað sýnir vogin þegar efnin eru hætt að freyða?"
              options={MASS_OPTIONS}
              outcome="minna"
              explanation={
                <>
                  Gasið sem myndaðist er koldíoxíð og það fór út um stútinn. Atómin í því eru enn
                  til, en þau eru ekki lengur á voginni.
                </>
              }
              onDone={advance}
            >
              <Bottle reading={grams(BEFORE_G - GAS_G)} open after />
            </PredictionStep>
          )}

          {step === 1 && (
            <PredictionStep
              key="closed"
              setup={
                <>
                  <p className="text-sm text-warm-700">
                    Nú er tilraunin endurtekin í lokaðri flösku. Matarsódinn er í litlu glasi inni í
                    flöskunni, tappinn er skrúfaður fastur og flöskunni síðan hallað svo að efnin
                    blandist.
                  </p>
                  <Bottle reading={grams(BEFORE_G)} open={false} />
                </>
              }
              question="Hvað sýnir vogin þegar efnin eru hætt að freyða?"
              options={MASS_OPTIONS}
              outcome="sama"
              explanation={
                <>
                  Ekkert atóm komst út og ekkert bættist við. Í efnahvarfi raðast atómin saman á
                  nýjan hátt, en þau hverfa ekki og ný verða ekki til. Þess vegna breytist massinn
                  ekki. Þetta er massavarðveislulögmálið.
                </>
              }
              onDone={advance}
            >
              <Bottle reading={grams(BEFORE_G)} open={false} after />
            </PredictionStep>
          )}

          {step === 2 && (
            <PredictionStep
              key="subscript"
              setup={
                <>
                  <p className="text-center font-mono text-lg font-bold text-warm-800">
                    H<sub>2</sub> + O<sub>2</sub> → H<sub>2</sub>O
                  </p>
                  <p className="mt-1 text-sm text-warm-700">
                    Vinstra megin við örina eru 2 súrefnisatóm, en hægra megin er aðeins 1.
                  </p>
                </>
              }
              question={
                <>
                  Má laga jöfnuna með því að breyta H<sub>2</sub>O í H<sub>2</sub>O<sub>2</sub>?
                </>
              }
              options={[
                { id: 'ja', label: 'Já, þá eru jafnmörg atóm beggja megin' },
                { id: 'nei', label: 'Nei, þá stendur annað efni í jöfnunni' },
              ]}
              outcome="nei"
              explanation={
                <>
                  Lágstöfunum (litlu tölunum) má aldrei breyta: þeir segja hvaða efni þetta er.
                  Stuðullinn fyrir framan formúluna segir hve margar einingar eru af efninu og honum
                  má breyta.
                </>
              }
              onDone={advance}
            >
              <div className="flex gap-2">
                <Substance molecule={WATER.products[0]} name="vatn" />
                <Substance molecule={PEROXIDE} name="vetnisperoxíð" />
              </div>
              <p className="mt-2 text-sm text-warm-700">
                Vetnisperoxíð er annað efni en vatn: það er notað til að bleikja hár og sótthreinsa
                sár.
              </p>
            </PredictionStep>
          )}

          {step === 3 &&
            (() => {
              const task = (
                <div
                  data-item-start
                  className="bg-white rounded-xl shadow-md p-4 text-sm text-warm-800 phone:p-3"
                >
                  Stilltu jöfnuna með því að bæta við heilum sameindum. Fylgstu með römmunum og
                  atómtöflunni.
                </div>
              );
              const editor = (
                <EquationEditor
                  reactants={WATER.reactants}
                  products={WATER.products}
                  reactantCoeffs={rc}
                  productCoeffs={pc}
                  onReactantCoeffChange={(i, v) => setRc((c) => c.map((x, j) => (j === i ? v : x)))}
                  onProductCoeffChange={(i, v) => setPc((c) => c.map((x, j) => (j === i ? v : x)))}
                />
              );
              const tray = (
                <MoleculeTray
                  reactants={WATER.reactants}
                  products={WATER.products}
                  reactantCoeffs={rc}
                  productCoeffs={pc}
                />
              );
              const counter = <AtomCounter elements={balance.elements} />;
              const status = (
                <div
                  role="status"
                  className="rounded-xl border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
                >
                  {balanced
                    ? 'Nú eru 4 vetnisatóm og 2 súrefnisatóm beggja megin við örina og engri formúlu var breytt.'
                    : balance.isBalanced
                      ? NOT_REDUCED
                      : 'Atómin standast ekki enn á.'}
                </div>
              );
              const forward = (
                <button
                  type="button"
                  disabled={!balanced}
                  onClick={armed(finish)}
                  className="w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Áfram
                </button>
              );
              // On a laptop the equation and its units sit beside the atom table
              // and Áfram, so the whole step shows at 1366 by 768.
              return wide ? (
                <div className="space-y-4">
                  {task}
                  <div className="grid grid-cols-[3fr_2fr] gap-4 items-start">
                    <div className="space-y-4">
                      {editor}
                      {tray}
                    </div>
                    <div className="space-y-4">
                      {counter}
                      {status}
                      {forward}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="max-w-lg mx-auto space-y-3 phone:space-y-2">
                  {task}
                  {editor}
                  {tray}
                  {counter}
                  {status}
                  {forward}
                </div>
              );
            })()}
        </div>
      </div>
    </div>
  );
}
