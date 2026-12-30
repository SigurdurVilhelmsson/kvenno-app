/**
 * Nærmynd — two flasks of the water-gas shift, one started from reactants and
 * one from products, running to the same equilibrium. Nothing is graded or
 * stored. Built on the particle-view template (docs/particle-view-template.md);
 * every number comes from `engine/naermynd.ts`.
 *
 * It has no scenes to step through: one slider is the whole control, with the
 * game's own "Spila" and "Stöðva" beside it, in grey as every game's own
 * control is (`docs/game-ux-standard.md`). The bar is the way back. On a laptop
 * the view opens at the top of the screen, with the bar above it, so the whole
 * of it is on one screen, and it carries its own way back under the controls.
 *
 * Before the flasks the screen asks one prediction, what a flask started from
 * the products alone holds at equilibrium (`data/naermynd-prediction.ts`), on
 * every opening. It is never counted and never stored.
 */

import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  GasBox,
  PredictionStep,
  SectionBar,
  Unbroken,
  ball,
} from '@shared/components';
import { equationOf } from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import {
  formatDecimal,
  formatScientific,
  isWide,
  prefersReducedMotion,
  revealTop,
  useIsWide,
  useScreenTop,
} from '@shared/utils';

import { SPECIES_COLOR } from '../data/naermynd-colors';
import { PREDICTION } from '../data/naermynd-prediction';
import {
  C0,
  K,
  PARTICLES_PER_M,
  SPECIES,
  T_MAX,
  countsAt,
  qAt,
  settledTime,
  type FlaskId,
  REACTION,
} from '../engine/naermynd';
import { OpeningPicture } from './OpeningPicture';

const FLASKS: { id: FlaskId; title: string }[] = [
  { id: 'hvarfefni', title: 'Byrjað á hvarfefnum' },
  { id: 'myndefni', title: 'Byrjað á myndefnum' },
];

/** Scene time per second of real time while playing. */
const SPEED = 1.25;
const EXCHANGE_MS = 1800;
const SETTLED = Math.max(settledTime('hvarfefni'), settledTime('myndefni'));

/** Q for reading: a comma, and words where it is 0 or infinite. */
export function showQ(q: number): string {
  if (!Number.isFinite(q)) return '∞';
  if (q === 0) return '0';
  if (q >= 0.01 && q < 1000) return formatDecimal(q, q < 0.1 ? 3 : q < 10 ? 2 : 1);
  return formatScientific(q, 2);
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Twenty places per species on a jittered grid, a different layout per flask. */
function places(seed: number) {
  const n = SPECIES.length * 20;
  const cols = 10;
  const rows = n / cols;
  const rand = seeded(seed);
  const cells = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map((cell) => ({
    x: ((cell % cols) + 0.5 + (rand() - 0.5) * 0.5) / cols,
    y: (Math.floor(cell / cols) + 0.5 + (rand() - 0.5) * 0.5) / rows,
  }));
}

const W = 200;
const H = 170;
const R = 5;

function Flask({
  id,
  t,
  offset,
  still,
}: {
  id: FlaskId;
  t: number;
  offset: number;
  still: boolean;
}) {
  const counts = countsAt(id, t);
  const spots = useMemo(() => places(id === 'hvarfefni' ? 11 : 29), [id]);
  const label = `${FLASKS.find((f) => f.id === id)!.title}: ${SPECIES.map(
    (s) => `${counts[s]} ${s}`
  ).join(', ')}.`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
      data-live
    >
      <GasBox x={2} y={2} width={W - 4} height={H - 4} />
      {SPECIES.map((s, si) =>
        Array.from({ length: 20 }, (_, i) => {
          // At equilibrium the offset turns: one of each species goes and another
          // appears, so both reactions are seen to continue while the counts hold.
          const visible = (i - offset + 20) % 20 < counts[s];
          const p = spots[si * 20 + i];
          return (
            <circle
              key={`${s}-${i}`}
              cx={8 + p.x * (W - 16)}
              cy={8 + p.y * (H - 16)}
              r={R}
              fill={ball(SPECIES_COLOR[s])}
              style={{
                opacity: visible ? 1 : 0,
                transition: still ? undefined : 'opacity 400ms ease',
              }}
            />
          );
        })
      )}
    </svg>
  );
}

const GX = 34;
const GW = 300;
const GH = 150;
const LOG_MIN = -2;
const LOG_MAX = 2;

function y(q: number): number {
  const l = q <= 0 ? LOG_MIN : !Number.isFinite(q) ? LOG_MAX : Math.log10(q);
  const c = Math.max(LOG_MIN, Math.min(LOG_MAX, l));
  return 10 + ((LOG_MAX - c) / (LOG_MAX - LOG_MIN)) * (GH - 30);
}
const x = (t: number) => GX + (t / T_MAX) * (GW - GX - 8);

/** Blue for the flask of reactants and green for the flask of products, as in every game. */
const TRACE: Record<FlaskId, string> = { hvarfefni: '#1d4ed8', myndefni: '#15803d' };
/** K belongs to neither flask, so its line is dark grey, and dashed. */
const K_LINE = '#44403c';

function QGraph({ t }: { t: number }) {
  const lines = useMemo(
    () =>
      FLASKS.map((f) => {
        const pts: string[] = [];
        for (let i = 0; i <= 200; i++) {
          const ti = (i / 200) * T_MAX;
          pts.push(`${Math.round(x(ti) * 10) / 10},${Math.round(y(qAt(f.id, ti)) * 10) / 10}`);
        }
        return { id: f.id, d: `M${pts.join('L')}` };
      }),
    []
  );
  const ticks = [-2, -1, 0, 1, 2];
  return (
    <svg
      viewBox={`0 0 ${GW} ${GH}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`Q með tíma í báðum flöskum. Q byrjar í 0 í annarri og óendanlegu í hinni og stefnir í K = ${showQ(K)} í báðum.`}
      data-live
    >
      {ticks.map((k) => (
        <g key={k}>
          <line x1={GX} x2={GW - 8} y1={y(10 ** k)} y2={y(10 ** k)} stroke="#e5e7eb" />
          <text x={GX - 4} y={y(10 ** k) + 4} textAnchor="end" fontSize={10} fill="#57534e">
            {k === 0 ? '1' : `10${k < 0 ? '⁻' : ''}${['', '¹', '²'][Math.abs(k)]}`}
          </text>
        </g>
      ))}
      <line
        x1={GX}
        x2={GW - 8}
        y1={y(K)}
        y2={y(K)}
        stroke={K_LINE}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={GW - 10} y={y(K) - 5} textAnchor="end" fontSize={11} fontWeight={600} fill={K_LINE}>
        K = {showQ(K)}
      </text>
      {lines.map((l) => (
        <path key={l.id} d={l.d} fill="none" stroke={TRACE[l.id]} strokeWidth="2.5" />
      ))}
      <line x1={x(t)} x2={x(t)} y1={8} y2={GH - 20} stroke="#1f2937" strokeWidth={1} />
      {FLASKS.map((f) => (
        <circle key={f.id} cx={x(t)} cy={y(qAt(f.id, t))} r={4} fill={TRACE[f.id]} />
      ))}
      <text x={(GX + GW) / 2} y={GH - 4} textAnchor="middle" fontSize={10} fill="#57534e">
        tími →
      </text>
      <text x={8} y={GH / 2 - 10} fontSize={11} fontWeight={600} fill="#57534e">
        Q
      </text>
    </svg>
  );
}

function IceTable({ id, t }: { id: FlaskId; t: number }) {
  const start = countsAt(id, 0);
  const now = countsAt(id, t);
  const settled = t >= SETTLED;
  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="mb-1 text-left text-sm font-semibold text-warm-700">
        {FLASKS.find((f) => f.id === id)!.title}: fjöldi einda
      </caption>
      <thead>
        <tr className="text-warm-600">
          <th scope="col" className="text-left font-normal">
            <span className="sr-only">Lína</span>
          </th>
          {SPECIES.map((s) => (
            <th key={s} scope="col" className="px-1 text-right font-semibold">
              {s}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" className="text-left font-normal text-warm-600">
            Upphaf
          </th>
          {SPECIES.map((s) => (
            <td key={s} className="px-1 text-right">
              {start[s]}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className="text-left font-normal text-warm-600">
            Breyting
          </th>
          {SPECIES.map((s) => (
            <td key={s} className="px-1 text-right">
              {signed(now[s] - start[s])}
            </td>
          ))}
        </tr>
        <tr className="font-semibold">
          <th scope="row" className="text-left">
            {settled ? 'Jafnvægi' : 'Nú'}
          </th>
          {SPECIES.map((s) => (
            <td key={s} className="px-1 text-right">
              {now[s]}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

/** Which colour is which species. */
function Legend({ className }: { className: string }) {
  return (
    <ul className={`flex flex-wrap ${className}`}>
      {SPECIES.map((s) => (
        <li key={s} className="flex items-center gap-1">
          <svg width="12" height="12" aria-hidden="true">
            <circle cx="6" cy="6" r="5" fill={ball(SPECIES_COLOR[s])} />
          </svg>
          {s}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  onBack: () => void;
}

const NAERMYND_TITLE = 'Nærmynd';

export function NaermyndScreen({ onBack }: Props) {
  const [predicted, setPredicted] = useKept('NaermyndScreen.predicted', false);
  useScreenTop(predicted ? 'flasks' : 'prediction', { anyWidth: true });
  // On a laptop the view opens at the top of the screen, so the flasks, the graph, the
  // slider, the tables and the text are on one screen. Declared after `useScreenTop`, which
  // puts the page at its top first; both run before the view is painted.
  const sceneRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (predicted && isWide()) {
      revealTop(sceneRef.current, { anyWidth: true, always: true, instant: true });
    }
  }, [predicted]);
  if (predicted) return <NaermyndFlasks onBack={onBack} sceneRef={sceneRef} />;
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title={NAERMYND_TITLE} onBack={onBack} />
      <PredictionStep
        setup={(revealed) => (
          <>
            <p className="mb-2 text-sm text-warm-700 phone:mb-1 phone:text-center phone:text-xs phone-land:sr-only">
              <span className="phone:sr-only">{PREDICTION.setup}</span>{' '}
              <span className="whitespace-nowrap">{PREDICTION.equation}</span>
            </p>
            <OpeningPicture revealed={revealed} />
          </>
        )}
        question={PREDICTION.question}
        options={PREDICTION.options}
        outcome={PREDICTION.outcome}
        explanation={PREDICTION.explanation}
        onDone={() => setPredicted(true)}
      >
        <p className="text-center text-xs text-warm-600">{PREDICTION.caption}</p>
      </PredictionStep>
    </div>
  );
}

function NaermyndFlasks({
  onBack,
  sceneRef,
}: Props & { sceneRef: RefObject<HTMLDivElement | null> }) {
  const [still] = useKept('NaermyndFlasks.still', prefersReducedMotion);
  const wide = useIsWide();
  const [t, setT] = useKept('NaermyndFlasks.t', 0);
  const [playing, setPlaying] = useState(false);
  const [offset, setOffset] = useKept('NaermyndFlasks.offset', 0);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = ((now - last) / 1000) * SPEED;
      last = now;
      setT((prev) => Math.min(T_MAX, prev + dt));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, setT]);

  useEffect(() => {
    if (playing && t >= T_MAX) setPlaying(false);
  }, [playing, t]);

  const atEquilibrium = t >= SETTLED;
  useEffect(() => {
    if (still || !atEquilibrium) return;
    const id = setInterval(() => setOffset((o) => (o + 1) % 20), EXCHANGE_MS);
    return () => clearInterval(id);
  }, [still, atEquilibrium, setOffset]);

  const play = () => {
    if (t >= T_MAX) setT(0);
    setPlaying((p) => !p);
  };

  const stage =
    t === 0 ? (
      <p>
        Í báðum flöskum eru jafnmörg atóm: í annarri sem CO og H₂O, í hinni sem CO₂ og H₂. Í þeirri
        fyrri er Q = 0, því þar er ekkert myndefni. Í þeirri seinni er Q óendanlegt (∞), því þar er
        ekkert hvarfefni og núll í nefnaranum. Hvorugt rúmast á grafinu, svo ferlarnir byrja við
        brúnirnar. Ýttu á Spila eða dragðu sleðann.
      </p>
    ) : atEquilibrium ? (
      <p>
        Báðar flöskurnar enda í sömu blöndu, 11 CO, 11 H₂O, 9 CO₂ og 9 H₂ og Q = K = {showQ(K)} í
        báðum. Hvörfin hætta ekki: sameindir hvarfast enn í báðar áttir, en jafnhratt, svo fjöldinn
        helst sá sami.
      </p>
    ) : (
      <p>
        Í fyrri flöskunni er Q minna en K og hvarfið gengur til hægri. Í þeirri seinni er Q stærra
        en K og hvarfið gengur til vinstri. Stuðlarnir í jöfnunni eru allir 1, svo breytingin er
        jafnstór fyrir öll efnin: þegar eitt CO hvarfast myndast eitt CO₂ og öfugt.
      </p>
    );

  const qGraph = (
    <div className="rounded-xl border border-warm-200 p-2">
      <div className="mb-1 text-sm font-semibold text-warm-700">Q með tíma</div>
      <QGraph t={t} />
    </div>
  );

  const equation = (
    <div className="mb-3 rounded-xl border border-warm-200 bg-warm-50 p-3 text-center">
      <p className="font-mono text-sm text-warm-900 sm:text-base">{equationOf(REACTION)}</p>
      <p className="text-sm text-warm-700">
        <Unbroken text="Vatnsgashvarfið við {800 °C}. {Q = [CO₂]·[H₂] / ([CO]·[H₂O])}, reiknað úr blöndunni eins og hún er núna." />{' '}
        <Unbroken text={`Í jafnvægi er það {K = ${showQ(K)}}.`} />
      </p>
    </div>
  );

  const flaskCard = (f: (typeof FLASKS)[number]) => {
    const q = qAt(f.id, t);
    return (
      <div
        key={f.id}
        className={`rounded-xl border border-warm-200 p-1.5 sm:p-2 ${
          wide
            ? '[&>svg]:mx-auto [&>svg]:max-h-[max(8rem,calc(100dvh-29rem))]'
            : 'lg:[&>svg]:max-h-[max(12rem,calc(100dvh-27rem))]'
        }`}
      >
        <div className="mb-1 text-sm font-semibold" style={{ color: TRACE[f.id] }}>
          {f.title}
        </div>
        <Flask id={f.id} t={t} offset={offset} still={still} />
        <div className="mt-1 text-center text-lg font-bold text-warm-800 phone:text-base">
          Q = {showQ(q)}
        </div>
        <div className="text-center text-sm text-warm-600">
          {Math.abs(q - K) / K < 0.005
            ? 'Q = K'
            : q < K
              ? 'Q < K: til hægri'
              : 'Q > K: til vinstri'}
        </div>
      </div>
    );
  };

  const controls = (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-xl border-2 border-warm-200 bg-warm-50 p-3 ${
        wide ? '' : 'mb-3'
      }`}
    >
      {/* At the end of the run "Spila" starts it again from the beginning. */}
      <button
        type="button"
        onClick={play}
        className="min-w-24 rounded-lg border-2 border-warm-300 bg-white px-4 py-2 font-semibold text-warm-800 hover:bg-warm-100 pointer-coarse:min-h-11"
      >
        {playing ? 'Stöðva' : 'Spila'}
      </button>
      <label
        className={`flex flex-1 items-center gap-2 text-sm font-semibold text-warm-800 ${
          wide ? 'min-w-40' : 'min-w-48'
        }`}
      >
        Tími
        <input
          type="range"
          min={0}
          max={T_MAX}
          step="0.05"
          value={t}
          onChange={(e) => {
            setPlaying(false);
            setT(Number(e.target.value));
          }}
          className={`h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat`}
        />
      </label>
    </div>
  );

  const stageText = (
    <div aria-live="polite" className="mb-2 space-y-3 leading-relaxed text-warm-800">
      {stage}
    </div>
  );
  const scaleNote = (
    <p className="text-xs text-warm-500">
      Ein eind = {formatDecimal(1 / PARTICLES_PER_M, 3)} M og hver flaska byrjar með{' '}
      {formatDecimal(C0, 3)} M af hvoru efni. Fjöldinn er námundaður að heilum eindum, en Q er
      reiknað úr styrkjunum sjálfum. Bókin gefur ekki upp hve hratt þetta gerist, svo hraðinn er
      valinn til sýnis og tímaásinn hefur engar einingar.
    </p>
  );

  return (
    <div className="mx-auto max-w-4xl lg:max-w-6xl">
      <SectionBar title={NAERMYND_TITLE} onBack={onBack} />
      <div className="rounded-lg bg-white p-4 shadow-md sm:p-6 md:p-8 phone:p-3">
        <h2 className="mb-3 text-lg font-bold text-warm-800 sm:text-xl phone:mb-2 phone:text-base">
          Tvær leiðir að sama jafnvægi
        </h2>

        {wide ? (
          // A laptop: the whole view on one screen. Each flask stands over its own table, and
          // the Q graph over the slider that drives all three, with the way back under it:
          // the screen opens with the view at its top and the bar above it (`NaermyndScreen`).
          <div ref={sceneRef} data-scene className="scroll-mt-3">
            {equation}
            <div className="mb-3 grid grid-cols-3 gap-3">
              {FLASKS.map((f) => (
                <div key={f.id} className="space-y-3">
                  {flaskCard(f)}
                  <div className="rounded-xl border border-warm-200 p-2">
                    <IceTable id={f.id} t={t} />
                  </div>
                </div>
              ))}
              <div className="flex flex-col gap-3">
                {qGraph}
                {controls}
                <Legend className="gap-x-4 gap-y-1 text-sm text-warm-700" />
                <div className="mt-auto flex">
                  <ActionButton onClick={onBack}>Til baka í valmynd</ActionButton>
                </div>
              </div>
            </div>
            {stageText}
            {scaleNote}
          </div>
        ) : (
          <>
            {equation}

            {/* The Q graph stays under the slider. */}
            <div className="mx-auto mb-3 grid max-w-2xl grid-cols-2 gap-2 sm:gap-3">
              {FLASKS.map((f) => flaskCard(f))}
            </div>

            <Legend className="mb-3 gap-x-4 gap-y-1 text-sm text-warm-700" />

            {controls}

            <div className="mb-3 grid gap-3 md:grid-cols-2">
              {qGraph}
              <div className="space-y-3 rounded-xl border border-warm-200 p-2">
                {FLASKS.map((f) => (
                  <IceTable key={f.id} id={f.id} t={t} />
                ))}
              </div>
            </div>

            {stageText}
            {scaleNote}
          </>
        )}
      </div>
    </div>
  );
}
