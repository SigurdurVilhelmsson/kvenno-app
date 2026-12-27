import { Flame, Unknown, scatter } from '@shared/components';

import { type GasLawQuestion, type GasState, type Variable } from '../types';
import { answerText, answerUnit } from '../utils/gas-calculations';
import { statedGiven } from '../utils/given';
import { FLOOR, GasCylinder, WALL_L, WALL_R } from './GasCylinder';

/**
 * What a question states, and beside it the gas it is about: one state for the ideal gas law,
 * and the states before and after the change for the others. What is asked about is a question
 * mark in both the list and the drawing until the answer is on screen.
 *
 * The gas is drawn in the cylinder of Kanna and Nærmynd, whatever its container is. Two things
 * are to scale, the volume and the number of circles, and only between a question's own two
 * states. A volume or an amount the question asks about is not drawn before it is answered.
 */

const VARS: readonly Variable[] = ['P', 'V', 'T', 'n'];
const SUBSCRIPT = ['₁', '₂'];
const STATE_NAMES = ['Fyrir', 'Eftir'];

/** The drawing: the larger volume reaches this high, in the cylinder's own litres. */
const FULL_VOLUME = 34;
const ONE_STATE_VOLUME = 26;
const MOST_CIRCLES = 15;
const VIEW = { x: 20, y: 40, width: 200, height: 258 };
const PLACES = scatter(MOST_CIRCLES, { left: 0, right: 146, top: 0, bottom: 150 }, 11).map((p) => ({
  x: p.x / 146,
  y: p.y / 150,
}));

/** The tyre, the balloon and the bottle are all drawn as one cylinder, and the page says so. */
const DRAWN_AS = 'Gasið er teiknað í strokki með stimpli, hvert sem ílátið er í dæminu.';

/** What stands in one line of the list. */
interface Line {
  variable: Variable;
  symbol: string;
  text: string;
  asked: boolean;
}

function linesOf(question: GasLawQuestion, state: GasState, index: number, answered: boolean) {
  const two = question.second !== undefined;
  const last = two ? 1 : 0;
  return VARS.flatMap((variable): Line[] => {
    const asked = variable === question.find && index === last;
    const given = state[variable];
    if (!asked && !given) return [];
    const stated = asked
      ? {
          symbol: variable as string,
          text: answered ? `${answerText(question)} ${answerUnit(question)}` : '?',
        }
      : statedGiven(variable, given!);
    return [
      {
        variable,
        symbol: two ? `${stated.symbol}${SUBSCRIPT[index]}` : stated.symbol,
        text: stated.text,
        asked,
      },
    ];
  });
}

/** One quantity in both states as numbers, the asked one from the answer. */
function amounts(question: GasLawQuestion, variable: Variable): [number | null, number | null] {
  const first = question.given[variable]?.value ?? null;
  const second =
    variable === question.find ? question.answer : (question.second?.[variable]?.value ?? first);
  return [first, second];
}

/** How the gas is drawn in one state: `null` where the question asks for it. */
function drawingOf(question: GasLawQuestion, index: number, answered: boolean) {
  const { find, second } = question;
  const hides = (variable: Variable) => find === variable && !answered && (!second || index === 1);
  const share = (variable: Variable) => {
    const [a, b] = amounts(question, variable);
    // A quantity the question never states stays the same.
    if (!second || a === null || b === null) return 1;
    return [a, b][index] / Math.max(a, b);
  };
  const most = second && question.given.n ? MOST_CIRCLES : 10;
  const T1 = question.given.T?.value;
  const T2 = second?.T?.value;
  return {
    volume: hides('V') ? null : (second ? FULL_VOLUME : ONE_STATE_VOLUME) * share('V'),
    circles: hides('n') ? null : Math.round(most * share('n')),
    /** The question says the gas is heated. */
    heated: index === 1 && T1 !== undefined && T2 !== undefined && T2 > T1,
  };
}

/** What holds the piston: a weight at constant pressure, locks at constant volume. */
function heldBy(question: GasLawQuestion): 'weight' | 'locks' | undefined {
  if (question.gasLaw === 'charles' || question.gasLaw === 'avogadro') return 'weight';
  return question.gasLaw === 'gay-lussac' ? 'locks' : undefined;
}

function Drawing({
  question,
  index,
  answered,
}: {
  question: GasLawQuestion;
  index: number;
  answered: boolean;
}) {
  const { volume, circles, heated } = drawingOf(question, index, answered);
  const middle = (WALL_L + WALL_R) / 2;
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      className={`block h-auto shrink-0 ${question.second ? 'w-20 phone:w-8' : 'w-28 phone:w-11'}`}
      aria-hidden="true"
      data-gas-drawing={index}
      data-volume={volume ?? '?'}
      data-circles={circles ?? '?'}
      data-heated={heated || undefined}
    >
      {heated && (
        <>
          <Flame x={middle - 24} y={FLOOR + 32} height={29} />
          <Flame x={middle + 24} y={FLOOR + 32} height={29} />
        </>
      )}
      <GasCylinder
        V={volume ?? undefined}
        rim={VIEW.y + 6}
        held={volume === null ? undefined : heldBy(question)}
        dots={volume === null || circles === null ? [] : PLACES.slice(0, circles)}
      />
      {(volume === null || circles === null) && (
        <Unknown x={middle} y={volume === null ? 165 : 200} size={84} />
      )}
    </svg>
  );
}

interface GivenStatesProps {
  question: GasLawQuestion;
  /** The answer is on screen: the question mark becomes the number. */
  answered?: boolean;
  /** Draw the gas beside the list. The law step shows the list alone. */
  drawn?: boolean;
}

export function GivenStates({ question, answered = false, drawn = false }: GivenStatesProps) {
  const states = question.second ? [question.given, question.second] : [question.given];
  const list = (
    <div
      className={
        states.length === 2
          ? 'grid grid-cols-2 gap-2 md:grid-cols-1 lg:grid-cols-2 phone:grid-cols-2 phone:gap-1.5'
          : ''
      }
      data-given-states={states.length}
    >
      {states.map((state, index) => (
        <div
          key={index}
          role="group"
          aria-label={states.length === 2 ? STATE_NAMES[index] : 'Gasið'}
          className="flex min-w-0 items-center gap-3 rounded-lg bg-white px-3 py-2 phone:gap-1.5 phone:px-1.5 phone:py-1"
        >
          {drawn && <Drawing question={question} index={index} answered={answered} />}
          <div className={`min-w-0 text-sm ${states.length === 2 ? 'phone:text-[13px]' : ''}`}>
            {states.length === 2 && (
              <p className="font-bold text-warm-700 phone:leading-tight">{STATE_NAMES[index]}</p>
            )}
            <ul
              className={
                states.length === 1 && !drawn ? 'flex flex-wrap gap-x-4' : 'phone:leading-snug'
              }
            >
              {linesOf(question, state, index, answered).map((line) => (
                <li
                  key={line.variable}
                  className={`whitespace-nowrap ${
                    line.asked ? 'font-bold text-kvenno-orange-700' : 'text-warm-800'
                  }`}
                  data-line={line.symbol}
                >
                  <span className="font-semibold">{line.symbol}</span> = {line.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
  if (!drawn) return list;
  return (
    <>
      {list}
      <p className="mt-2 text-xs text-warm-600 phone:sr-only">{DRAWN_AS}</p>
    </>
  );
}
