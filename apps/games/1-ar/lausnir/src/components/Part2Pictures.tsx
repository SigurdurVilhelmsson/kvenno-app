import type { ReactNode } from 'react';

import { Beaker, Crystal, Scattered, Thermometer, Unknown, lighter } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { particlesIn, type ConcentrationScenario, type SolutionState } from '../data/scenarios';
import { formatSolubility, interpolateSolubility, type SolubilityData } from '../data/solubility';

/**
 * The picture on each of part 2's questions: a glass before the change and the same glass after
 * it, each with its numbers under it. The glass after is the answer drawn, so it holds a question
 * mark until the answer is right or has been given.
 */

const DRAWING = 'mx-auto h-32 w-24 phone:h-24 phone:w-18';

/** One glass: its name, the drawing and the lines under it. */
function Glass({
  name,
  drawing,
  children,
}: {
  name: string;
  drawing: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="text-center">
      <div className="mb-1 text-sm font-semibold text-warm-700">{name}</div>
      {drawing}
      <div className="mt-1 text-xs text-warm-700">{children}</div>
    </div>
  );
}

function Sign({ children, under }: { children: ReactNode; under?: string }) {
  return (
    <div className="text-center">
      <div aria-hidden={under ? undefined : true} className="text-2xl text-warm-400">
        {children}
      </div>
      {under && <div className="text-xs text-warm-600">{under}</div>}
    </div>
  );
}

/** What the drawn things stand for, under the glasses. */
function PictureKey({ children }: { children: ReactNode }) {
  return <p className="text-balance text-center text-xs text-warm-600">{children}</p>;
}

const SOLUTION = { x: 10, y: 14, width: 60, height: 96, line: 1.6 };
const SOLUTION_FOOT = SOLUTION.y + SOLUTION.height;
/** How tall the largest volume of a picture stands. */
const FULL = 84;

function SolutionGlass({
  name,
  state,
  most,
  asked = false,
}: {
  name: string;
  state: SolutionState;
  /** The largest volume in the picture, in mL. */
  most: number;
  asked?: boolean;
}) {
  if (asked) {
    return (
      <Glass
        name={name}
        drawing={
          <svg viewBox="0 0 80 120" className={DRAWING} role="img" aria-label="Óþekkt">
            <Beaker {...SOLUTION}>
              <Unknown x={40} y={64} size={40} />
            </Beaker>
          </svg>
        }
      >
        <div>?</div>
        <div>?</div>
        <div className="text-sm font-bold">? M</div>
      </Glass>
    );
  }
  const level = SOLUTION_FOOT - (state.volumeML / most) * FULL;
  const count = particlesIn(state);
  return (
    <Glass
      name={name}
      drawing={
        <svg viewBox="0 0 80 120" className={DRAWING} aria-hidden="true">
          <Beaker {...SOLUTION} level={level}>
            <Scattered
              groups={[{ kind: 'eind', count, color: '#1d4ed8', r: 2.1 }]}
              room={(r) => ({
                left: SOLUTION.x + r + 2,
                right: SOLUTION.x + SOLUTION.width - r - 2,
                top: level + r + 4,
                bottom: SOLUTION_FOOT - r - 2,
              })}
            />
          </Beaker>
        </svg>
      }
    >
      <div>{count} eindir</div>
      <div>{state.volumeML} mL</div>
      <div className="text-sm font-bold text-warm-900">
        {formatDecimal(state.concentration, 1)} M
      </div>
    </Glass>
  );
}

export function SolutionPicture({
  scenario,
  showAfter,
}: {
  scenario: ConcentrationScenario;
  showAfter: boolean;
}) {
  const { visualBefore, visualBefore2, visualAfter } = scenario;
  const most = Math.max(visualBefore.volumeML, visualAfter.volumeML);
  return (
    <div className="my-4 phone:my-2" data-before-after>
      <div className="flex items-center justify-center gap-4 phone:gap-2">
        <SolutionGlass
          name={visualBefore2 ? 'Lausn 1' : 'Fyrir'}
          state={visualBefore}
          most={most}
        />
        {visualBefore2 && (
          <>
            <Sign>+</Sign>
            <SolutionGlass name="Lausn 2" state={visualBefore2} most={most} />
          </>
        )}
        <Sign>→</Sign>
        <SolutionGlass
          name={visualBefore2 ? 'Blandan' : 'Eftir'}
          state={visualAfter}
          most={most}
          asked={!showAfter}
        />
      </div>
      <PictureKey>Hver doppa, ein eind, stendur fyrir 0,01 mól.</PictureKey>
    </div>
  );
}

/** The substance in the beaker, drawn as this many pieces. */
const PIECES = 20;
const WARMED = { x: 9, y: 14, width: 60, height: 80, level: 28 };
const WARMED_FOOT = WARMED.y + WARMED.height;

/** Where the pieces that stay undissolved lie: rows from the bottom up, eight, seven, six. */
const heap = (count: number) => {
  const places: { x: number; y: number }[] = [];
  for (let row = 0, left = count; left > 0; row += 1) {
    const here = Math.min(left, 8 - row);
    for (let i = 0; i < here; i += 1)
      places.push({
        x: WARMED.x + WARMED.width / 2 - 1 + (i - (here - 1) / 2) * 6.2,
        y: WARMED_FOOT - 4 - row * 4.6,
      });
    left -= here;
  }
  return places;
};

/**
 * A beaker with the same pieces of the substance before and after. What is dissolved
 * is spread through the water; what is not lies on the bottom as grains, and a gas is on its way
 * out through the surface as bubbles.
 */
function WarmedGlass({
  name,
  compound,
  temperature,
  most,
  bubbles = false,
  asked = false,
}: {
  name: string;
  compound: SolubilityData;
  temperature: number;
  /** The solubility all the pieces stand for. */
  most: number;
  /** A gas that leaves the water as it warms is drawn as bubbles. */
  bubbles?: boolean;
  /** How much dissolves is still the question: the beaker holds a question mark. */
  asked?: boolean;
}) {
  const solubility = interpolateSolubility(compound, temperature);
  const share = solubility / most;
  const dissolved = Math.floor(PIECES * Math.min(share, 1));
  const left = PIECES - dissolved;
  const gas = compound.type === 'gas';
  const rows = left > 15 ? 3 : left > 8 ? 2 : left > 0 ? 1 : 0;

  return (
    <Glass
      name={name}
      drawing={
        <svg
          viewBox="0 0 88 100"
          className={DRAWING}
          role="img"
          aria-label={asked ? 'Óþekkt' : `${compound.formula} í vatni við ${temperature} °C`}
        >
          <Beaker {...WARMED} line={1.4}>
            {asked ? (
              <Unknown
                x={WARMED.x + WARMED.width / 2}
                y={(WARMED.level + WARMED_FOOT) / 2}
                size={34}
              />
            ) : (
              <>
                <Scattered
                  groups={[{ kind: 'uppleyst', count: dissolved, color: compound.color, r: 2.1 }]}
                  room={(r) => ({
                    left: WARMED.x + r + 5,
                    right: WARMED.x + WARMED.width - r - 3,
                    top: WARMED.level + r + (gas ? 14 : 4),
                    bottom: WARMED_FOOT - r - (gas ? 3 : 4 + rows * 4.8),
                  })}
                />
                {!gas &&
                  heap(left).map(({ x, y }) => (
                    <Crystal key={`${x}-${y}`} x={x} y={y} size={4.8} color={compound.color} />
                  ))}
                {gas &&
                  bubbles &&
                  Array.from({ length: left }, (_, i) => (
                    <circle
                      key={i}
                      cx={WARMED.x + 8 + ((i * 11) % 47)}
                      cy={WARMED.level - 8 + ((i * 7) % 19)}
                      r={2.4}
                      fill="#ffffff"
                      fillOpacity={0.75}
                      stroke={lighter(compound.color, 0.2)}
                      strokeWidth={0.8}
                    />
                  ))}
              </>
            )}
          </Beaker>
          <Thermometer x={80} y={16} foot={95} width={5} share={temperature / 100} />
        </svg>
      }
    >
      <div>{temperature} °C</div>
      <div className="text-sm font-bold text-warm-900">
        Leysni: {asked ? '?' : `${formatSolubility(solubility)} g`}
      </div>
    </Glass>
  );
}

export function TemperaturePicture({
  compound,
  tempBefore,
  tempAfter,
  showAfter,
}: {
  compound: SolubilityData;
  tempBefore: number;
  tempAfter: number;
  showAfter: boolean;
}) {
  // The pieces of a gas are what dissolves in the colder of the two beakers. When the water warms,
  // the rest leaves as bubbles; when it cools, there is room for more, and nothing bubbles. A
  // solid lies on the bottom until it dissolves.
  const most =
    compound.type === 'gas'
      ? interpolateSolubility(compound, Math.min(tempBefore, tempAfter))
      : Math.max(...compound.solubility);
  return (
    <div className="my-4 phone:my-2" data-before-after>
      <div className="flex items-center justify-center gap-4 phone:gap-3">
        <WarmedGlass name="Fyrir" compound={compound} temperature={tempBefore} most={most} />
        <Sign under={tempAfter > tempBefore ? 'Hitað' : 'Kælt'}>→</Sign>
        <WarmedGlass
          name="Eftir"
          compound={compound}
          temperature={tempAfter}
          most={most}
          bubbles={tempAfter > tempBefore}
          asked={!showAfter}
        />
      </div>
      {/* Bubbles are named only once they are drawn: before the answer, they would be the answer. */}
      <PictureKey>
        {compound.type === 'solid'
          ? 'Doppurnar eru efnið sem er uppleyst, kornin á botninum eru óuppleyst. Leysnin á við 100 g af vatni.'
          : `${
              showAfter && tempAfter > tempBefore
                ? 'Doppurnar eru uppleyst gas, loftbólurnar gas á leið úr vatninu.'
                : 'Doppurnar sýna hve mikið gas getur verið uppleyst í vatninu.'
            } Leysnin á við 100 g af vatni, með hreint gas yfir því við 1 atm.`}
      </PictureKey>
    </div>
  );
}
