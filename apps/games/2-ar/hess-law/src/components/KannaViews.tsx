import type { ReactNode } from 'react';

import {
  Ball,
  CardPicture,
  Scattered,
  Shadow,
  Stick,
  Thermometer,
  Unknown,
  Vessel,
  darker,
  matte,
  shine,
} from '@shared/components';

import { CUPS, LEDGER_ROWS } from '../data/kanna';

const HEAT = '#dc2626';
const WORK = '#2563eb';
const SYSTEM = '#15803d';

/** An arrow for what crosses between a system and its surroundings, with its letter beside it. */
function FlowArrow({
  from,
  to,
  letter,
  at,
}: {
  from: [number, number];
  to: [number, number];
  letter: 'q' | 'w';
  /** Where the letter stands. */
  at?: [number, number];
}) {
  const colour = letter === 'q' ? HEAT : WORK;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const along = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const base = [to[0] - along[0] * 10, to[1] - along[1] * 10];
  const head = [
    to,
    [base[0] - along[1] * 6, base[1] + along[0] * 6],
    [base[0] + along[1] * 6, base[1] - along[0] * 6],
  ];
  return (
    <g data-flow={letter}>
      {/* A pale edge, so that the arrow reads on whatever it crosses. */}
      <path
        d={`M${from.join()} L${base.join()} M${head.map((point) => point.join()).join(' L')} Z`}
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinejoin="round"
        opacity="0.75"
      />
      <line x1={from[0]} y1={from[1]} x2={base[0]} y2={base[1]} stroke={colour} strokeWidth="3.5" />
      <polygon points={head.map((point) => point.join()).join(' ')} fill={colour} />
      {at && (
        <text
          x={at[0]}
          y={at[1]}
          textAnchor="middle"
          fontSize="16"
          fontStyle="italic"
          fontWeight="700"
          fill={colour}
        >
          {letter}
        </text>
      )}
    </g>
  );
}

const SKIN = { hand: '#b67d5a', leg: '#d8a684', fists: '#e6bd9d' };
const skinLine = (skin: string) => darker(skin, 0.4);

/** A hand warmer lying in an open hand. */
function HandWarmer({ revealed }: { revealed: boolean }) {
  return (
    <>
      <path
        d="M3 112 C30 108 58 104 84 106 C120 109 156 110 196 107 C214 105 228 98 240 88 C247 82 256 88 252 97 C246 112 226 124 202 128 C172 133 140 136 110 136 C76 136 40 136 3 136 Z"
        fill={matte(SKIN.hand)}
        stroke={skinLine(SKIN.hand)}
        strokeWidth="1.2"
      />
      <path
        d="M126 74 Q168 64 210 74 Q216 88 210 103 Q168 113 126 103 Q120 88 126 74 Z"
        fill={matte('#efe4cf')}
        stroke="#a58f6a"
        strokeWidth="1.2"
        data-pack
      />
      <path d="M131 76 V101 M205 76 V101" stroke="#c3ad85" strokeWidth="1.5" />
      <path
        d="M78 114 C92 104 106 96 122 94 C132 93 135 102 126 106 C114 111 106 118 94 126 Z"
        fill={matte(SKIN.hand)}
        stroke={skinLine(SKIN.hand)}
        strokeWidth="1.2"
      />
      {revealed ? (
        <>
          <FlowArrow from={[168, 64]} to={[168, 36]} letter="q" at={[184, 56]} />
          <FlowArrow from={[168, 103]} to={[168, 129]} letter="q" />
        </>
      ) : (
        <Unknown x={168} y={89} size={30} />
      )}
    </>
  );
}

/** A cold pack against an ankle. */
function ColdPack({ revealed }: { revealed: boolean }) {
  return (
    <>
      <Shadow x={164} y={137} width={170} />
      <path
        d="M118 3 C120 34 121 62 112 88 C104 100 98 112 100 124 C102 134 112 136 124 136 H226 C236 136 240 130 238 124 C235 116 224 112 210 109 C190 104 176 96 170 84 C163 66 163 34 166 3 Z"
        fill={matte(SKIN.leg)}
        stroke={skinLine(SKIN.leg)}
        strokeWidth="1.2"
      />
      {/* The ankle bone, and the lines between the toes. */}
      <path
        d="M124 97 Q131 89 138 96 M223 136 Q221 129 227 126 M213 136 Q210 127 217 122"
        fill="none"
        stroke={skinLine(SKIN.leg)}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M158 42 Q172 38 180 46 Q186 68 208 88 Q213 98 203 105 Q186 108 172 98 Q153 82 150 52 Q150 44 158 42 Z"
        fill={matte('#6cb6e3')}
        stroke="#2f7eae"
        strokeWidth="1.2"
        data-pack
      />
      <path
        d="M150 56 Q158 84 184 104"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        opacity="0.6"
      />
      {revealed ? (
        <FlowArrow from={[122, 72]} to={[162, 72]} letter="q" at={[137, 62]} />
      ) : (
        <Unknown x={136} y={68} size={32} />
      )}
    </>
  );
}

/** One fist round the wire: the back of the hand under four fingers. */
function Fist({ x, side }: { x: number; side: 1 | -1 }) {
  return (
    <g>
      <path
        d={`M${x - 24} 108 H${x + 24} L${x + 24 - side * 6} 140 H${x - 24 - side * 6} Z`}
        fill={matte(SKIN.fists)}
        stroke={skinLine(SKIN.fists)}
        strokeWidth="1"
      />
      {[0, 1, 2, 3].map((finger) => (
        <rect
          key={finger}
          x={x - 25 + finger * 12.5}
          y={finger === 0 || finger === 3 ? 84 : 81}
          width="12.5"
          height={finger === 0 || finger === 3 ? 30 : 34}
          rx="6"
          fill={matte(SKIN.fists)}
          stroke={skinLine(SKIN.fists)}
          strokeWidth="1"
        />
      ))}
    </g>
  );
}

/** A wire held in two fists and bent up and down at its middle. */
function BentWire({ revealed }: { revealed: boolean }) {
  const steel = '#9aa7b1';
  return (
    <>
      {revealed && <circle cx="160" cy="66" r="24" fill={shine('#f97316')} data-hot />}
      <path
        d="M90 96 Q150 96 160 118 Q170 96 230 96"
        fill="none"
        stroke="#9aa7b1"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <Stick x1={34} y1={96} x2={104} y2={96} color={steel} width={6} />
      <Stick x1={216} y1={96} x2={286} y2={96} color={steel} width={6} />
      <Stick x1={102} y1={96} x2={160} y2={66} color={steel} width={6} />
      <Stick x1={160} y1={66} x2={218} y2={96} color={steel} width={6} />
      <Ball x={160} y={66} r={3} color={steel} />
      <Fist x={72} side={1} />
      <Fist x={248} side={-1} />
      {revealed ? (
        <>
          <FlowArrow from={[88, 66]} to={[124, 66]} letter="w" at={[104, 57]} />
          <FlowArrow from={[232, 66]} to={[196, 66]} letter="w" at={[216, 57]} />
        </>
      ) : (
        <Unknown x={160} y={44} size={32} />
      )}
    </>
  );
}

const SCENES = { handhitari: HandWarmer, bakstur: ColdPack, vir: BentWire };

/** What crosses between the system and its surroundings, said for a screen reader. */
const CROSSES: Record<keyof typeof SCENES, { asked: string; shown: string }> = {
  handhitari: {
    asked: 'Hve mikla orku kerfið hefur eftir hvarfið er það sem spurt er um.',
    shown: 'Varmi, q, fer úr kerfinu í umhverfið.',
  },
  bakstur: {
    asked: 'Hvað flyst á milli pokans og ökklans er það sem spurt er um.',
    shown: 'Varmi, q, fer úr umhverfinu í kerfið.',
  },
  vir: {
    asked: 'Hvað verður um hitastigið þar sem vírinn bognar er það sem spurt er um.',
    shown: 'Vinna, w, er unnin á kerfinu og vírinn hitnar þar sem hann bognar.',
  },
};

/**
 * A system in its surroundings, as the book draws it (kafli 5, „Vermi“), with the thing itself in
 * place of the book's circle: the system is named in green, everything else is around it, and once
 * the prediction is in, an arrow shows the heat or the work that crosses between them.
 */
export function SystemView({
  scene,
  system,
  surroundings,
  note,
  revealed,
}: {
  scene: keyof typeof SCENES;
  /** What the system is here: „efnin í pokanum“. */
  system: string;
  /** What stands for the surroundings here: „höndin og loftið“. */
  surroundings: string;
  /** One line under the picture: the sign and what the process is called. */
  note: string;
  revealed: boolean;
}) {
  const Scene = SCENES[scene];
  const said = `Kerfi: ${system}. Umhverfi: ${surroundings}. ${CROSSES[scene][revealed ? 'shown' : 'asked']}`;
  return (
    <figure
      className="mx-auto w-full max-w-sm phone:max-w-xs [@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[16rem]"
      data-system-view={revealed ? 'shown' : 'asked'}
    >
      <svg viewBox="0 0 320 146" className="w-full h-auto" role="img" aria-label={said}>
        <rect
          x="2"
          y="2"
          width="316"
          height="142"
          rx="12"
          fill="#fffbeb"
          stroke="#d6d3d1"
          strokeWidth="2"
        />
        <Scene revealed={revealed} />
        <g fontSize="12">
          <text x="12" y="19" fontWeight="700" fill="#57534e">
            Umhverfi
          </text>
          <text x="12" y="33" fill="#57534e">
            {surroundings}
          </text>
          <text x="308" y="19" textAnchor="end" fontWeight="700" fill={SYSTEM}>
            Kerfi
          </text>
          <text x="308" y="33" textAnchor="end" fill={SYSTEM}>
            {system}
          </text>
        </g>
      </svg>
      {revealed && (
        <figcaption className="mt-1 text-center text-sm font-semibold text-warm-800" data-note>
          {note}
        </figcaption>
      )}
    </figure>
  );
}

const FOAM = '#e9e4da';
const FOOT = 122;
/** What takes part in the reaction in a cup. */
const REACTANTS = { kind: 'efni', color: '#e11d48', r: 4.2 };

/**
 * An insulated cup cut open: a thick foam wall, the water in it, a thermometer and the reactants.
 * `middle` is where it stands and `top` where the water's surface is.
 */
function Cup({
  middle,
  top,
  share,
  warm,
  balls,
  children,
}: {
  middle: number;
  top: number;
  /** How high the thermometer's column stands, or null where it is not read. */
  share: number | null;
  warm: boolean;
  /** How many particles of the reactants are drawn. */
  balls: number;
  children?: ReactNode;
}) {
  const left = middle - 42;
  return (
    <g>
      <Shadow x={middle + 2} y={FOOT + 1} width={112} />
      <path
        d={`M${left - 8} 26 H${left} V${FOOT - 9} H${left + 84} V26 H${left + 92} L${left + 87} ${FOOT} H${left - 3} Z`}
        fill={matte(FOAM)}
        stroke="#a8a08f"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <Vessel
        outline={`M${left} 27 V${FOOT - 9} H${left + 84} V27`}
        body={{ x: left, width: 84 }}
        level={{ y: top, x: middle, rx: 41, ry: 3.4 }}
        bottom={FOOT - 9}
        color={warm ? '#f3b9b0' : undefined}
        line={0.8}
      >
        <Scattered
          groups={[{ ...REACTANTS, count: balls }]}
          room={(r) => ({
            left: left + r + 5,
            right: left + 54 - r,
            top: top + r + 5,
            bottom: FOOT - 12 - r,
          })}
        />
        {share !== null && (
          <Thermometer x={left + 68} y={8} foot={FOOT - 14} width={8} share={share} />
        )}
        {children}
      </Vessel>
    </g>
  );
}

/** Units of drawing per gram of water: twice the water stands twice as high. */
const LEVEL_PER_GRAM = 0.36;
/** The thermometers in the cups read from 10 °C to 35 °C. */
const shareOf = (reading: string) => (Number.parseFloat(reading.replace(',', '.')) - 10) / 25;

/**
 * Two insulated cups, one with twice the water of the other and as much of the reactants in each,
 * with what each thermometer reads: before the reaction, and after it once `revealed`.
 */
export function CupsView({ revealed }: { revealed: boolean }) {
  const middle = [125, 355];
  const reads = CUPS.map((cup) =>
    revealed
      ? `${cup.before} fyrir hvarfið og ${cup.after} eftir það`
      : `${cup.before} fyrir hvarfið`
  );
  return (
    <div
      className="mx-auto [@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[17rem]"
      data-cups={revealed ? 'after' : 'before'}
    >
      <CardPicture
        width={480}
        height={130}
        label={`Tvö einangruð glös með jafn miklu af efnum. ${CUPS.map(
          (cup, i) => `Í glasinu með ${cup.grams} g af vatni eru ${reads[i]}.`
        ).join(' ')}${revealed ? '' : ' Hitastigið eftir hvarfið er það sem spurt er um.'}`}
        columns={CUPS.map((cup, i) => ({
          at: middle[i],
          name: `${cup.grams} g af vatni`,
          value: (
            <span data-cup-reading>
              {cup.before} → {revealed ? cup.after : '?'}
            </span>
          ),
        }))}
        keys={[{ color: REACTANTS.color, name: 'efnin sem hvarfast' }]}
      >
        {CUPS.map((cup, i) => (
          <Cup
            key={cup.grams}
            middle={middle[i]}
            top={FOOT - 9 - cup.grams * LEVEL_PER_GRAM}
            share={shareOf(revealed ? cup.after : cup.before)}
            warm={revealed}
            balls={6}
          />
        ))}
      </CardPicture>
    </div>
  );
}

/**
 * The ledger's cup: the water has warmed by what it took up, and the reaction in it is the system
 * whose q is asked. Once shown, the heat goes from the one to the other.
 */
export function LedgerCup({ revealed }: { revealed: boolean }) {
  const [water, reaction] = LEDGER_ROWS;
  return (
    <CardPicture
      width={480}
      height={130}
      label={`Einangrað glas með vatni og efnahvarfi í því. Vatnið er umhverfið og q þess er ${water.heat}. Efnahvarfið er kerfið og q þess er ${
        revealed ? `${reaction.heat}: varminn fór úr því í vatnið` : 'það sem spurt er um'
      }.`}
      notes={[
        {
          x: 84,
          y: 58,
          text: (
            <>
              Umhverfi: vatnið
              <br />q = {water.heat}
            </>
          ),
        },
        {
          x: 396,
          y: 58,
          text: (
            <span className="text-green-800">
              Kerfi: efnahvarfið
              <br />q ={' '}
              {revealed ? reaction.heat : <span className="text-kvenno-orange-700">?</span>}
            </span>
          ),
        },
      ]}
    >
      <Cup middle={240} top={42} share={0.6} warm balls={7}>
        {revealed && (
          <>
            <FlowArrow from={[212, 70]} to={[212, 50]} letter="q" at={[226, 60]} />
          </>
        )}
      </Cup>
    </CardPicture>
  );
}

/** Who took up heat and who gave it off, with the sum under them. */
export function LedgerView() {
  return (
    <table className="mx-auto text-sm tabular-nums" data-ledger>
      <caption className="mb-1 text-xs font-semibold text-warm-600">Varmi, q</caption>
      <tbody>
        {LEDGER_ROWS.map((row, i) => (
          <tr
            key={row.who}
            className={
              i === LEDGER_ROWS.length - 1
                ? 'border-t-2 border-warm-400 font-semibold'
                : 'border-b border-warm-200'
            }
          >
            <th scope="row" className="px-3 py-1 text-left font-normal text-warm-700">
              {row.who}
            </th>
            <td className="px-3 py-1 text-right text-warm-900">{row.heat}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
