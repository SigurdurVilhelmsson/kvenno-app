import { useEffect, useId, useRef } from 'react';

import { SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, formatDecimal, revealSpan, useArmedAfter } from '@shared/utils';

import { power as formatPower } from '../data/botnfall';
import { KANNA_SALTS, SALT_NOTES } from '../data/salts';
import { formatScientific, molarSolubility, solubilityWithCommonIon } from '../engine/ksp';
import { Sci } from './Sci';

/**
 * Kanna — the discovery phase. No right or wrong, no score.
 *
 * Two things to discover, and the second is the one students never expect.
 *
 * **"Torleyst" is a number.** A Year-1 student learned from
 * `1-ar/utfellingarhvorf` that AgCl does not dissolve. It does: 1,3 × 10⁻⁵ M of
 * it, which is small and is not zero. Eleven salts to pick from show a range
 * of many orders of magnitude hiding inside one word. A solubility is printed
 * to one figure, `um 1 × 10⁻⁵ M`: enough to compare salts by, and not the answer
 * to a problem part 2 asks a page later (it was, until 2026-12-27).
 *
 * **Adding one of its own ions makes it far less soluble still.**
 * `samjónahrif`. The slider is the phase's whole argument: drag it and AgCl's
 * solubility falls by a factor of seven thousand, without anything being
 * removed from the beaker. What happens is said only once it has happened.
 */

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

/** Each step adds ten times as much as the one before it. */
const STEPS = [0, 0.0001, 0.001, 0.01, 0.1];

// The bar's log scale, taken from every solubility the screen can draw: each
// salt in pure water and at each slider step. A fixed floor used to sit at
// 10⁻⁹ M, and the slider takes AgI, AgBr, FeCO₃ and Mn(OH)₂ below it — so the
// most suppressed cases, the ones the phase exists to show, drew an empty
// bar, which reads as a solubility of zero.
const LOG_SOLUBILITIES = KANNA_SALTS.flatMap((s) =>
  STEPS.map((c) => Math.log10(solubilityWithCommonIon(s, 'anion', c).exact))
);
const LOG_LO = Math.floor(Math.min(...LOG_SOLUBILITIES));
const LOG_HI = Math.ceil(Math.max(...LOG_SOLUBILITIES));
/** The powers of ten printed under the bars: every third one, from one end to the other. */
const TICKS = Array.from({ length: (LOG_HI - LOG_LO) / 3 + 1 }, (_, i) => LOG_LO + 3 * i);

/** One figure: enough to compare salts by, and never an answer to a problem in part 2. */
const about = (value: number) => `um ${formatScientific(value, 1)}`;

/** How many times less dissolves, in words: the size of the change, not its digits. */
function timesLess(factor: number): string {
  if (factor < 1.1) return 'Leysnin er næstum sú sama og í hreinu vatni. Dragðu sleðann lengra.';
  if (factor < 10) {
    return `Leysnin er ${formatDecimal(factor, 1)} sinnum minni en í hreinu vatni.`;
  }
  const power = Math.min(Math.floor(Math.log10(factor)), 6);
  const words = ['', '10', '100', '1 000', '10 000', '100 000', 'milljón'][power];
  return `Leysnin er meira en ${words} sinnum minni en í hreinu vatni.`;
}

export function KannaScreen({ onComplete, onBack }: Props) {
  const [formula, setFormula] = useKept('KannaScreen.formula', 'AgCl');
  const [stepIndex, setStepIndex] = useKept('KannaScreen.stepIndex', 0);
  const [moved, setMoved] = useKept('KannaScreen.moved', false);
  const chipsRef = useRef<HTMLDivElement>(null);
  const saltCardRef = useRef<HTMLDivElement>(null);
  const commonIonRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const onwardRef = useRef<HTMLButtonElement>(null);
  const commonIonHeadingId = useId();
  const saltNameId = useId();
  const sliderId = useId();
  // The slider brings "Áfram" in: a press that lands on it at once is dropped.
  const armed = useArmedAfter(400, moved);

  // On a phone, picking a salt from the lower rows of the list could leave its
  // card below the fold: the list and the card are brought on screen together
  // where they fit, the card alone where they do not (design §4). Focus moves
  // to the card, named by the salt, so a screen reader hears what was picked;
  // the next Tab reaches the slider.
  const pick = (next: string) => {
    setFormula(next);
    requestAnimationFrame(() => {
      focusTarget(saltCardRef.current);
      revealSpan(saltCardRef.current, [chipsRef.current]);
    });
  };

  // When the student lets go of the slider — its native `change`, not the
  // `input` React's onChange follows, so the page never moves under a finger
  // still dragging — the bars, the samjónahrif line and the button that the
  // first move brings are shown with as much of the box above them as fits.
  // At any width: on a laptop the button appears under the box, and the box
  // is where the student is looking.
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return;
    const reveal = () =>
      revealSpan(onwardRef.current, [commonIonRef.current, barsRef.current], { anyWidth: true });
    let again: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      requestAnimationFrame(reveal);
      // With reduced motion a new block's margin lands a frame after the block:
      // measured once more, or the button ends a few pixels under the screen.
      clearTimeout(again);
      again = setTimeout(reveal, 80);
    };
    slider.addEventListener('change', settle);
    return () => {
      clearTimeout(again);
      slider.removeEventListener('change', settle);
    };
  }, []);

  const salt = KANNA_SALTS.find((s) => s.formula === formula)!;
  const note = SALT_NOTES.get(salt.formula);
  const pure = molarSolubility(salt);
  const concentration = STEPS[stepIndex];
  const { exact } = solubilityWithCommonIon(salt, 'anion', concentration);
  const suppression = pure / exact;

  // A log bar: solubilities here span more than twelve powers of ten, so a
  // linear bar would show one filled cell and the rest empty.
  const barWidth = (value: number) => {
    const clamped = Math.min(Math.max(Math.log10(value), LOG_LO), LOG_HI);
    return `${((clamped - LOG_LO) / (LOG_HI - LOG_LO)) * 100}%`;
  };

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar title="Hve mikið leysist?" onBack={onBack} />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2 className="mb-4 text-xl font-bold text-warm-800 sm:text-2xl phone:mb-2 phone:text-base">
          Hvað þýðir „torleyst“?
        </h2>

        <p className="mb-6 text-warm-700 phone:mb-3">
          Torleyst salt leysist líka, bara mjög lítið. Veldu sölt og berðu þau saman.{' '}
          <strong>Mólarleysnin s</strong> segir hve mörg mól af saltinu eru í einum lítra af
          mettaðri lausn. <strong>Leysnimargfeldið Ksp</strong> er reiknað úr styrk jónanna í henni
          við <span className="whitespace-nowrap">25 °C</span>.
        </p>

        {/* On a phone a grid of four (three below 360 px, six on its side),
            each formula whole on one line in its cell. */}
        <div
          ref={chipsRef}
          role="group"
          aria-label="Salt"
          className="mb-6 flex flex-wrap gap-2 phone:mb-3 phone:grid phone:grid-cols-3 phone:gap-1.5 min-[360px]:phone:grid-cols-4 phone-land:grid-cols-6"
        >
          {KANNA_SALTS.map((s) => (
            <button
              key={s.formula}
              type="button"
              aria-pressed={s.formula === formula}
              onClick={() => pick(s.formula)}
              className={`game-btn rounded-lg border-2 px-3 py-2 font-mono text-sm pointer-coarse:min-h-11 phone:whitespace-nowrap phone:px-0.5 phone:py-1.5 ${
                s.formula === formula
                  ? 'border-orange-400 bg-orange-50 font-semibold text-orange-900'
                  : 'border-warm-200 bg-white text-warm-700 hover:bg-warm-50'
              }`}
            >
              {s.formula}
            </button>
          ))}
        </div>

        {/* On a phone held sideways the salt and the slider sit side by side. */}
        <div className="phone-land:grid phone-land:grid-cols-2 phone-land:items-start phone-land:gap-3">
          <div
            ref={saltCardRef}
            role="group"
            aria-labelledby={saltNameId}
            className="mb-6 rounded-xl border-2 border-warm-200 bg-warm-50 p-4 sm:p-5 phone:mb-3 phone:p-3"
          >
            <div
              id={saltNameId}
              className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 phone:mb-2"
            >
              <span className="font-mono text-2xl text-warm-900 phone:text-xl">{salt.formula}</span>
              <span className="text-sm text-warm-600">{salt.name}</span>
            </div>
            {/* Two columns where there is room. On a phone the two sit side by
              side from 360 px, with the numbers a size smaller; below that
              each column is narrower than the word Leysnimargfeldi, and they
              stack. */}
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 sm:gap-4 phone:gap-x-3 phone:gap-y-1 min-[360px]:phone:grid-cols-2">
              <div>
                <dt className="text-warm-600">Leysnimargfeldi, Ksp</dt>
                <dd className="font-mono text-lg text-warm-900 phone:text-base">
                  <Sci value={salt.ksp} />
                </dd>
              </div>
              <div>
                <dt className="text-warm-600">Mólarleysni í hreinu vatni, s</dt>
                <dd className="font-mono text-lg text-warm-900 phone:text-base">
                  <span className="whitespace-nowrap">{about(pure)} M</span>
                </dd>
              </div>
            </dl>
            {note?.context && (
              <p className="mt-3 text-sm text-warm-700 phone:mt-2">{note.context}</p>
            )}
            {/* Where the two books disagree (AgI, Ag₂CrO₄, CaCO₃, BaSO₄), a student checking
                the Icelandic appendix finds another number; BaSO₄'s molar solubility is 14
                times different. The maintainer's note says why the salt was kept; this tells
                the student (mobile-pass decision 121). */}
            {note?.divergenceNote && (
              <p className="mt-2 text-sm text-warm-600">
                Íslenska kennslubókin gefur annað Ksp. Hér er notað gildið úr ensku kennslubókinni
                (Brown).
              </p>
            )}
          </div>

          <div
            ref={commonIonRef}
            role="group"
            aria-labelledby={commonIonHeadingId}
            className="mb-6 rounded-xl border-2 border-sky-200 bg-sky-50 p-4 sm:p-5 phone:mb-3 phone:p-3"
          >
            <h3 id={commonIonHeadingId} className="mb-1 font-semibold text-sky-900">
              Bættu {salt.anion} út í, jón sem er líka í saltinu
            </h3>
            <p className="mb-4 text-sm text-sky-800 phone:mb-2">
              Jónin kemur úr öðru salti, sem er auðleyst. Fylgstu með leysninni.
            </p>
            <label htmlFor={sliderId} className="block text-sm font-semibold text-sky-900">
              Styrkur {salt.anion} sem bætt er við (M)
            </label>

            {/* The track is 16 px tall; on a touch screen the whole 44 px strip
              around it takes the finger. */}
            <input
              id={sliderId}
              ref={sliderRef}
              type="range"
              min={0}
              max={STEPS.length - 1}
              step={1}
              value={stepIndex}
              aria-valuetext={`${formatDecimal(concentration)} M`}
              onChange={(e) => {
                setStepIndex(Number(e.target.value));
                setMoved(true);
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
            />
            <div className="mb-4 flex justify-between font-mono text-xs text-sky-700 phone:mb-2">
              {STEPS.map((s) => (
                <span key={s}>{formatDecimal(s)}</span>
              ))}
            </div>

            <div ref={barsRef} className="space-y-2">
              <p className="text-sm font-semibold text-sky-900">Mólarleysni {salt.formula}</p>
              <Bar
                label="Í hreinu vatni"
                width={barWidth(pure)}
                value={about(pure)}
                tone="bg-sky-400"
              />
              <Bar
                label={
                  concentration === 0
                    ? `Engu ${salt.anion} bætt við enn`
                    : `Í ${formatDecimal(concentration)} M ${salt.anion}`
                }
                width={barWidth(exact)}
                value={about(exact)}
                tone="bg-orange-400"
              />
              {/* The scale the two bars are read on. The end labels stay inside the box. */}
              <div aria-hidden="true" className="relative h-5 font-mono text-xs text-sky-700">
                {TICKS.map((power, i) => (
                  <span
                    key={power}
                    style={{ left: `${((power - LOG_LO) / (LOG_HI - LOG_LO)) * 100}%` }}
                    className="absolute h-1 border-l border-sky-600"
                  >
                    <span
                      className={`absolute top-1 whitespace-nowrap ${
                        i === 0 ? 'left-0' : i === TICKS.length - 1 ? 'right-0' : '-translate-x-1/2'
                      }`}
                    >
                      {formatPower(power)}
                    </span>
                  </span>
                ))}
              </div>
              <p className="text-xs text-sky-800">
                Lograkvarði: hver merkt tala er <span className="whitespace-nowrap">1 000</span>{' '}
                sinnum stærri en sú næsta til vinstri.
              </p>
            </div>

            {concentration > 0 && (
              <p className="mt-4 rounded-lg bg-white/70 p-3 text-sm text-sky-900 phone:mt-2 phone:px-3 phone:py-2">
                {timesLess(suppression)}
                {suppression >= 1.1 && (
                  <>
                    {' '}
                    Þetta heita <strong>samjónahrif</strong> og skýringin kemur í{' '}
                    <span className="whitespace-nowrap">1. hluta</span>.
                  </>
                )}
              </p>
            )}
          </div>
        </div>

        {/* A page to try things on (docs/game-ux-standard.md): a line says what
            is left to try, and the one orange way on stands there once it has
            been tried. */}
        <div className="border-t border-warm-200 pt-6 phone:pt-3">
          {moved ? (
            <button
              ref={onwardRef}
              type="button"
              onClick={armed(onComplete)}
              className="game-btn w-full rounded-xl bg-kvenno-orange-600 px-4 py-3 font-bold text-white hover:bg-kvenno-orange-700"
            >
              Áfram
            </button>
          ) : (
            <p role="status" className="text-center text-sm text-warm-600">
              Dragðu sleðann til að halda áfram.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Bar({
  label,
  width,
  value,
  tone,
}: {
  label: string;
  width: string;
  value: string;
  tone: string;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-xs text-sky-800">
        <span>{label}</span>
        <span className="whitespace-nowrap font-mono">{value} M</span>
      </div>
      <div className="h-5 overflow-hidden rounded bg-white">
        <div className={`h-full ${tone} transition-all duration-300`} style={{ width }} />
      </div>
    </div>
  );
}
