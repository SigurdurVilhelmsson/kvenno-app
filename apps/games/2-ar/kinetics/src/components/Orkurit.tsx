import { deltaH, energyText, letterOf, placeAt, type Profile } from '../data/orkurit';

const WIDTH = 340;
const HEIGHT = 200;
const LEFT = 30;
const RIGHT = 330;
const TOP = 24;
const BOTTOM = 172;

const CURVE = '#57534e';
const WITH_CATALYST = '#0f766e';
const NAMES = {
  hvarfefni: 'hvarfefni',
  tindur: 'tindur',
  milliefni: 'dalur',
  myndefni: 'myndefni',
} as const;

interface OrkuritProps {
  profile: Profile;
  /** A second way, with a catalyst, drawn over the first. */
  catalysed?: Profile;
  /** What stands at each turning point: a letter to choose, or its energy. */
  marks?: 'letters' | 'energies';
  /** Names the parts of the curve, for the teaching page. */
  explained?: boolean;
  /** One of several side by side: the curve alone. */
  small?: boolean;
  /** The energies the axis spans, where several drawings share one. */
  range?: readonly [number, number];
}

/** A smooth curve that is level at each of its turning points. */
function pathOf(profile: Profile, x: (i: number) => number, y: (e: number) => number): string {
  const lead = 14;
  const last = profile.length - 1;
  const parts = [`M ${x(0) - lead} ${y(profile[0])} L ${x(0)} ${y(profile[0])}`];
  for (let i = 1; i <= last; i += 1) {
    const middle = (x(i - 1) + x(i)) / 2;
    parts.push(
      `C ${middle} ${y(profile[i - 1])} ${middle} ${y(profile[i])} ${x(i)} ${y(profile[i])}`
    );
  }
  parts.push(`L ${x(last) + lead} ${y(profile[last])}`);
  return parts.join(' ');
}

/** An energy profile: energy up, the reaction's progress to the right. */
export function Orkurit({ profile, catalysed, marks, explained, small, range }: OrkuritProps) {
  const all = [...profile, ...(catalysed ?? [])];
  const [low, high] = range ?? [Math.min(...all), Math.max(...all)];
  const bottom = small ? BOTTOM : BOTTOM - 22;
  const y = (energy: number) => bottom - ((energy - low) / (high - low)) * (bottom - TOP);
  const xOf = (curve: Profile) => (i: number) =>
    LEFT + 26 + (i / (curve.length - 1)) * (RIGHT - LEFT - 52);
  const x = xOf(profile);
  const described = profile
    .map((e, i) =>
      marks === 'letters'
        ? `${letterOf(i)} ${energyText(e)}`
        : `${NAMES[placeAt(profile, i)]} ${energyText(e)}`
    )
    .join(', ');
  const label =
    `Orkurit í kJ/mól: ${described}.` +
    (catalysed
      ? ` Með hvata: ${catalysed.map((e, i) => `${NAMES[placeAt(catalysed, i)]} ${energyText(e)}`).join(', ')}.`
      : '');

  /** What is written at the turning points of one curve. */
  const written = (curve: Profile, colour: string, skipEnds = false) =>
    curve.map((energy, i) => {
      if (skipEnds && (i === 0 || i === curve.length - 1)) return null;
      const isTop = i % 2 === 1;
      // The second way's last top stands on the first way's slope: its number goes to the right.
      const beside = skipEnds && isTop && i === curve.length - 2;
      return (
        <g key={i}>
          <circle cx={xOf(curve)(i)} cy={y(energy)} r="4" fill={colour} stroke="#fff" />
          <text
            x={xOf(curve)(i) + (beside ? 9 : 0)}
            y={y(energy) + (beside ? 0 : isTop ? -9 : 19)}
            textAnchor={beside ? 'start' : 'middle'}
            fontSize="15"
            fontWeight="700"
            fill={colour}
          >
            {marks === 'letters' ? letterOf(i) : energyText(energy)}
          </text>
        </g>
      );
    });

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className={`mx-auto block w-full rounded-lg bg-warm-50 ${small ? '' : 'max-w-md phone-land:max-w-xs'}`}
      data-orkurit
    >
      <path
        d={`M ${LEFT} ${TOP - 14} V ${BOTTOM + 4} H ${RIGHT}`}
        fill="none"
        stroke="#7a7168"
        strokeWidth={small ? 4 : 2}
      />
      {!small && (
        <>
          <text
            transform={`rotate(-90 17 ${(TOP + BOTTOM) / 2})`}
            x="17"
            y={(TOP + BOTTOM) / 2}
            textAnchor="middle"
            fontSize="13"
            className="fill-warm-700"
          >
            Orka (kJ/mól)
          </text>
          <text
            x={(LEFT + RIGHT) / 2}
            y={HEIGHT - 8}
            textAnchor="middle"
            fontSize="13"
            className="fill-warm-700"
          >
            Framvinda efnahvarfs
          </text>
        </>
      )}
      <path
        d={pathOf(profile, x, y)}
        fill="none"
        stroke={CURVE}
        strokeWidth={small ? 7 : 3}
        strokeLinecap="round"
      />
      {catalysed && (
        <path
          d={pathOf(catalysed, xOf(catalysed), y)}
          fill="none"
          stroke={WITH_CATALYST}
          strokeWidth="3"
          strokeDasharray="7 4"
          strokeLinecap="round"
        />
      )}
      {marks && written(profile, CURVE)}
      {marks && catalysed && written(catalysed, WITH_CATALYST, true)}
      {explained && <Explained profile={profile} x={x} y={y} />}
    </svg>
  );
}

/** The names on the teaching page's curve: what stands in the valley and what is measured. */
function Explained({
  profile,
  x,
  y,
}: {
  profile: Profile;
  x: (i: number) => number;
  y: (energy: number) => number;
}) {
  const last = profile.length - 1;
  const arrow = (at: number, from: number, to: number, name: string, colour: string) => {
    const tip = to > from ? 7 : -7;
    return (
      <g key={name} stroke={colour} fill="none" strokeWidth="2">
        <path d={`M ${at} ${y(from)} V ${y(to)}`} />
        <path d={`M ${at - 4} ${y(to) + tip} L ${at} ${y(to)} L ${at + 4} ${y(to) + tip}`} />
      </g>
    );
  };
  const text = (at: number, height: number, words: string, anchor: 'start' | 'middle' | 'end') => (
    <text
      x={at}
      y={height}
      textAnchor={anchor}
      fontSize="13"
      fontWeight="600"
      className="fill-warm-800"
      stroke="#faf9f7"
      strokeWidth="3"
      paintOrder="stroke"
    >
      {words}
    </text>
  );
  const dH = deltaH(profile);
  return (
    <>
      <path
        d={`M ${x(0)} ${y(profile[0])} H ${x(1)} M ${x(0)} ${y(profile[0])} H ${x(last)} M ${x(2)} ${y(profile[2])} H ${x(3)}`}
        stroke="#a8a29e"
        strokeDasharray="4 3"
      />
      {arrow(x(1), profile[0], profile[1], 'Ea 1', '#c04e0e')}
      {arrow(x(3), profile[2], profile[3], 'Ea 2', '#c04e0e')}
      {arrow(x(last), profile[0], profile[0] + dH, 'ΔH', '#1d4ed8')}
      {text(x(1) + 7, (y(profile[0]) + y(profile[1])) / 2 + 16, 'Ea 1', 'start')}
      {text(x(3), y(profile[2]) + 17, 'Ea 2', 'middle')}
      {text(x(last) + 6, (y(profile[0]) + y(profile[last])) / 2 + 5, 'ΔH', 'start')}
      {text(x(0) - 20, y(profile[0]) + 18, 'Hvarfefni', 'start')}
      {text(x(2), y(profile[2]) + 17, 'Milliefni', 'middle')}
      {text(x(last) + 16, y(profile[last]) + 17, 'Myndefni', 'end')}
    </>
  );
}
