import { Ball, CardPicture, ball, haze, token, type PictureKey } from '@shared/components';

import { SUCCESSIVE, firstEnergy, jumpAfter, kJ } from '../data/jonunarorka';
import { atomConfig, ionConfig, ionLabel, type Subshell } from '../engine/gildi';
import { OCCUPANCY_LABEL, type Occupancy } from '../engine/svigrum';
import { hundFilling } from '../utils/electrons';

/**
 * The pictures on Kanna's prediction cards (docs/drawing-style.md): atoms that lose one electron
 * each, with the energy it takes under them. Kanna's numbers are the evidence for shells and
 * subshells, so a picture never shows one before the prediction it belongs to: where the
 * electrons lie is a haze until then, and opens into shells.
 */

const NUCLEUS = '#dc2626';
const ELECTRON = '#2563eb';
/** An electron in 2p, once the student has met subshells. */
const P_ELECTRON = '#0d9488';
const RING = '#94a3b8';
const LINE = '#7a7168';
/** The bars of the energies, as the chart of the unknown element draws them. */
const BAR = '#5eead4';
const BAR_AFTER_JUMP = '#0f766e';

/**
 * How much of the arrangement the picture gives away: nothing, the shells, or the shells with
 * the electrons in 2p in a colour of their own.
 */
type Look = 'haze' | 'shells' | 'subshells';

interface AtomSpec {
  /** Sætistala. */
  z: number;
  /** Electrons already gone. */
  charge?: number;
  /** What it is, beside the drawing, where the name under it says something else: `K⁺`. */
  symbol?: string;
  name: string;
  value: string;
  asked: boolean;
  look: Look;
  /** The 2p subshell as boxes under the atom: drawn, or a question mark. */
  boxes?: 'drawn' | 'asked';
}

/** The shells of a configuration from the inside out, each as its electrons' subshells. */
function shellsOf(config: readonly Subshell[]): number[][] {
  const shells: number[][] = [];
  for (const { n, l, e } of config) {
    while (shells.length < n) shells.push([]);
    shells[n - 1].push(...Array<number>(e).fill(l));
  }
  return shells;
}

const counts = (config: readonly Subshell[]) => shellsOf(config).map((shell) => shell.length);

/** The 2p subshell of an atom in the second period, box by box. */
const boxes2p = (z: number): Occupancy[] =>
  hundFilling(atomConfig(z).find((s) => s.n === 2 && s.l === 1)?.e ?? 0, 3) as Occupancy[];

/** One atom, and the electron on its way out of it. */
function LosingAtom({
  x,
  y,
  radius,
  spec,
  dot,
}: {
  x: number;
  y: number;
  /** The outermost shell, or the edge of the haze. */
  radius: number;
  spec: AtomSpec;
  /** An electron's radius. */
  dot: number;
}) {
  const { z, charge = 0, look } = spec;
  const before = shellsOf(ionConfig(z, charge));
  const all = atomConfig(z).reduce((most, s) => Math.max(most, s.n), 0);
  // Every atom in a picture has its shells at the same distances, so a shell that is emptied
  // leaves a gap where it was.
  const small = all > 2;
  const core = small ? radius * 0.2 : 15;
  const at = (shell: number) => {
    const innermost = core + dot + (small ? 5 : 6);
    return all === 1 ? innermost : innermost + ((radius - innermost) * shell) / (all - 1);
  };
  const outermost = before.length - 1;
  const last = before[outermost];
  // The one that leaves is the last of the highest shell, which `ionConfig` takes first as well.
  const leaves = last[last.length - 1];
  const paintOf = (l: number) => (look === 'subshells' && l === 1 ? P_ELECTRON : ELECTRON);
  const out = x + radius + dot + 9;
  const from = look === 'haze' ? x + radius * 0.7 : x + at(outermost);
  return (
    <g data-atom={ionLabel(String(z), charge)} data-look={look}>
      {look === 'haze' ? (
        <circle cx={x} cy={y} r={radius * 1.12} fill={haze(ELECTRON)} />
      ) : (
        <g className="motion-safe:animate-[fade-in_0.6s_ease-out]">
          {before.map((shell, s) => {
            const r = at(s);
            const stay = s === outermost ? shell.slice(0, -1) : shell;
            // Spread so that the place on the right, where the electron leaves, is free.
            const places = s === outermost ? shell.length : stay.length;
            const turn = s === outermost ? 1 : 0.5;
            return (
              <g key={s}>
                <circle cx={x} cy={y} r={r} fill="none" stroke={RING} strokeWidth="1.3" />
                {stay.map((l, i) => {
                  const angle = ((i + turn) / places) * 2 * Math.PI;
                  return (
                    <circle
                      key={i}
                      cx={x + r * Math.cos(angle)}
                      cy={y + r * Math.sin(angle)}
                      r={dot}
                      fill={ball(paintOf(l))}
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
      )}
      {small ? (
        <circle cx={x} cy={y} r={core} fill={ball(NUCLEUS)} />
      ) : (
        <Ball x={x} y={y} r={core} color={NUCLEUS} text={`${z}+`} textColor="#fff" textSize={15} />
      )}
      <line
        x1={from}
        y1={y}
        x2={out - dot}
        y2={y}
        stroke={LINE}
        strokeWidth="1.6"
        strokeDasharray="3 3"
      />
      <circle cx={out} cy={y} r={dot * 1.25} fill={token(paintOf(leaves))} />
      <path
        d={`M${out + dot + 4} ${y}h13m-6 -5l6 5l-6 5`}
        fill="none"
        stroke={LINE}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

const BOX = 24;

/** The three 2p boxes under an atom, as the book draws them, or a question mark in their place. */
function Boxes2p({ x, y, z, asked }: { x: number; y: number; z: number; asked: boolean }) {
  const left = x - 1.5 * BOX;
  const boxes = boxes2p(z);
  return (
    <g data-subshell="2p" data-boxes={asked ? 'asked' : boxes.join(',')}>
      <text x={left - 7} y={y + BOX * 0.7} textAnchor="end" fontSize="16" fill="#44403c">
        2p
      </text>
      {boxes.map((held, i) => {
        const mid = left + (i + 0.5) * BOX;
        // One arrow stands in the middle of its box, two stand side by side.
        const up = held === 2 ? mid - 4.5 : mid;
        return (
          <g key={i}>
            <rect
              x={left + i * BOX}
              y={y}
              width={BOX}
              height={BOX}
              fill="#fff"
              stroke="#a8a29e"
              strokeWidth="1.6"
            />
            {asked ? (
              i === 1 && (
                <text
                  x={mid}
                  y={y + BOX * 0.79}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="700"
                  fill="#d95a1a"
                >
                  ?
                </text>
              )
            ) : (
              <g fill="none" stroke="#292524" strokeWidth="1.8" strokeLinecap="round">
                {held >= 1 && <path d={`M${up} ${y + 19}V${y + 5}m-3.5 4l3.5 -4l3.5 4`} />}
                {held === 2 && <path d={`M${mid + 4.5} ${y + 5}v14m-3.5 -4l3.5 4l3.5 -4`} />}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** What the picture says of one atom: its shells once they are drawn, its boxes, its energy. */
function said(spec: AtomSpec): string {
  const { z, charge = 0, symbol, name, value, asked, look, boxes } = spec;
  const energy = asked ? 'Orkan er það sem spurt er um.' : `Orkan er ${value}.`;
  const shells =
    look === 'haze' ? '' : ` Rafeindir í hvolfum: ${counts(ionConfig(z, charge)).join(', ')}.`;
  const orbitals =
    boxes === 'drawn'
      ? ` 2p: ${boxes2p(z)
          .map((e) => OCCUPANCY_LABEL[e])
          .join(', ')}.`
      : '';
  return `${name}${symbol ? ` (${symbol})` : ''}: ${energy}${shells}${orbitals}`;
}

const BARS = 58;

/** The energies of one atom's electrons as bars under them, with the place of the large step. */
function EnergyBars({ y, slot, energies }: { y: number; slot: number; energies: number[] }) {
  const max = Math.max(...energies);
  const jump = jumpAfter(energies);
  const base = y + BARS;
  return (
    <g data-successive-bars data-jump={jump}>
      <line x1="8" y1={base} x2={slot * energies.length - 8} y2={base} stroke="#d6d3d1" />
      {energies.map((value, i) => {
        const height = (value / max) * (BARS - 4);
        return (
          <rect
            key={i}
            x={(i + 0.5) * slot - 24}
            y={base - height}
            width={48}
            height={height}
            rx="3"
            fill={i < jump ? BAR : BAR_AFTER_JUMP}
          />
        );
      })}
      <path
        d={`M${jump * slot} ${y}V${base + 6}`}
        stroke="#f36b22"
        strokeWidth="2.5"
        strokeDasharray="6 4"
      />
    </g>
  );
}

/** A short phone needs the room for the options: a smaller picture, and no key under it. */
const SHORT_PHONE =
  '[@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[18rem] [@media(max-width:639.98px)_and_(max-height:600px)]:[&_[data-picture-key]]:hidden';

function AtomsPicture({
  atoms,
  bars,
  unit,
}: {
  atoms: readonly AtomSpec[];
  /** The energies as bars too, once they are all known. */
  bars?: number[];
  /** Printed once under the picture, where the columns are too narrow to carry it. */
  unit?: string;
}) {
  const width = 480;
  const slot = width / atoms.length;
  const heavy = atoms.some((a) => a.z > 10);
  const narrow = heavy && atoms.length > 2;
  const radius = heavy ? (narrow ? 37 : 44) : 40;
  const dot = heavy ? (narrow ? 3 : 3.8) : 5;
  const y = radius + 8;
  const drawn = y + radius + 8;
  const boxes = atoms.some((a) => a.boxes);
  const keys: PictureKey[] = [
    { color: NUCLEUS, name: 'Kjarni' },
    { color: ELECTRON, name: 'Rafeind' },
    ...(atoms.some((a) => a.look === 'subshells')
      ? [{ color: P_ELECTRON, name: 'Rafeind í 2p' }]
      : []),
  ];
  // The atom and its electron on the way out are centred over the names together.
  const reach = dot + 9 + dot + 17;
  const step = bars ? ` Stóra stökkið kemur á eftir ${jumpAfter(bars)}. rafeindinni.` : '';
  return (
    <div className={`mx-auto max-w-[26rem] ${SHORT_PHONE}`} data-kanna-picture>
      <CardPicture
        width={width}
        height={drawn + (boxes ? BOX + 8 : 0) + (bars ? BARS + 8 : 0)}
        label={`Ein rafeind er fjarlægð úr hverju atómi eða jón. ${atoms.map(said).join(' ')}${step}`}
        columns={atoms.map((a, i) => ({
          at: (i + 0.5) * slot,
          name: a.name,
          value: a.asked ? '?' : unit ? a.value.replace(` ${unit}`, '') : a.value,
          asked: a.asked,
        }))}
        notes={atoms.flatMap((a, i) =>
          a.symbol
            ? [
                {
                  x: (i + 0.5) * slot - reach / 2 - radius - 14,
                  y: 13,
                  text: a.symbol,
                },
              ]
            : []
        )}
        keys={keys}
      >
        {atoms.map((spec, i) => {
          const middle = (i + 0.5) * slot;
          return (
            <g key={spec.name}>
              <LosingAtom x={middle - reach / 2} y={y} radius={radius} spec={spec} dot={dot} />
              {spec.boxes && (
                <Boxes2p x={middle} y={drawn + 2} z={spec.z} asked={spec.boxes === 'asked'} />
              )}
            </g>
          );
        })}
        {bars && <EnergyBars y={drawn} slot={slot} energies={bars} />}
      </CardPicture>
      {unit && <p className="text-center text-xs text-warm-600">Jónunarorka ({unit})</p>}
    </div>
  );
}

interface PictureProps {
  revealed: boolean;
}

const energy = (value: number) => `${kJ(value)} kJ/mól`;

const ORDINALS = ['Fyrsta', 'Önnur'];

/** Kalíum loses its first electron, and then K⁺ its next. */
export function PotassiumPicture({ revealed }: PictureProps) {
  const { z, symbol, kJ: energies } = SUCCESSIVE.K;
  return (
    <AtomsPicture
      atoms={ORDINALS.map((ordinal, charge) => ({
        z,
        charge,
        symbol: ionLabel(symbol, charge),
        name: `${ordinal} jónunarorka`,
        value: energy(energies[charge]),
        asked: charge === 1 && !revealed,
        look: revealed ? 'shells' : 'haze',
      }))}
      bars={revealed ? energies.slice(0, ORDINALS.length) : undefined}
    />
  );
}

const CALCIUM_ELECTRONS = 4;

/** Kalsíum's first four electrons, one after another: at which does the large step come? */
export function CalciumPicture({ revealed }: PictureProps) {
  const { z, kJ: energies } = SUCCESSIVE.Ca;
  const shown = energies.slice(0, CALCIUM_ELECTRONS);
  return (
    <AtomsPicture
      unit="kJ/mól"
      atoms={shown.map((value, charge) => ({
        z,
        charge,
        name: `${charge + 1}. rafeind`,
        value: energy(value),
        asked: !revealed,
        look: revealed ? 'shells' : 'haze',
      }))}
      bars={revealed ? shown : undefined}
    />
  );
}

/** Three neighbours in the periodic table, the last of them asked about. */
function Neighbours({
  of,
  before,
  after,
  revealed,
  boxes = false,
}: {
  of: readonly { symbol: string; name: string }[];
  /** How the asked atom is drawn until the prediction is in; the others as they stay. */
  before: { asked: Look; known: Look };
  after: Look;
  revealed: boolean;
  boxes?: boolean;
}) {
  return (
    <AtomsPicture
      atoms={of.map(({ symbol, name }, i) => {
        const { z, kJ: value } = firstEnergy(symbol);
        const asked = i === of.length - 1 && !revealed;
        return {
          z,
          name,
          value: energy(value),
          asked,
          look: revealed ? after : asked ? before.asked : before.known,
          ...(boxes && { boxes: asked ? ('asked' as const) : ('drawn' as const) }),
        };
      })}
    />
  );
}

/** Vetni, helíum and then litíum, whose third electron begins a shell. */
export const LithiumPicture = ({ revealed }: PictureProps) => (
  <Neighbours
    of={[
      { symbol: 'H', name: 'Vetni' },
      { symbol: 'He', name: 'Helíum' },
      { symbol: 'Li', name: 'Litíum' },
    ]}
    before={{ asked: 'haze', known: 'shells' }}
    after="shells"
    revealed={revealed}
  />
);

/** Litíum, beryllíum and then bór, whose fifth electron begins 2p: the subshells are its answer. */
export const BoronPicture = ({ revealed }: PictureProps) => (
  <Neighbours
    of={[
      { symbol: 'Li', name: 'Litíum' },
      { symbol: 'Be', name: 'Beryllíum' },
      { symbol: 'B', name: 'Bór' },
    ]}
    before={{ asked: 'shells', known: 'shells' }}
    after="subshells"
    revealed={revealed}
  />
);

/** Kolefni, nitur and then súrefni, whose fourth 2p electron has to share a box. */
export const OxygenPicture = ({ revealed }: PictureProps) => (
  <Neighbours
    of={[
      { symbol: 'C', name: 'Kolefni' },
      { symbol: 'N', name: 'Nitur' },
      { symbol: 'O', name: 'Súrefni' },
    ]}
    before={{ asked: 'subshells', known: 'subshells' }}
    after="subshells"
    revealed={revealed}
    boxes
  />
);
