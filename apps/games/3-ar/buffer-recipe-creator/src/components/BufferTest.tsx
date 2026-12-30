import { useRef, type ReactNode } from 'react';

import { EquationText } from '@shared/components';
import { PARTICLE_COLOR } from '@shared/components/ParticleBeaker';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { useKept } from '@shared/hooks';
import { formatDecimal, printDecimal } from '@shared/utils';

import { bufferAfter, CAPACITY_STEP, capacityAt, waterAfter } from '../engine/profun';
import { CURVE_COLOR } from './BufferCurve';

/**
 * `Prófaðu stuðpúðann`: what a finished buffer is for. The same moles of strong acid or strong
 * base go into 1 L of it and into 1 L of pure water, and both readings stand side by side.
 *
 * It took the place of two panels on 2026-12-27. One drew the capacity curve under the title
 * `β (stuðpúðageta) vs pH`, with no unit and nothing to say what its height was, and hid the
 * comparison with water behind a button; the other compared two flasks under every question of
 * part 2, before the buffer it spoke of had been worked out. Now one panel holds both, and the
 * levels open it only once the buffer is made.
 *
 * The amounts are moles in one litre, so what the buttons add, what the bars show and what the
 * reactions count are the same number.
 */
export interface BufferTestProps {
  pKa: number;
  /** Moles of the weak acid and of its base in 1 L of the buffer. */
  acid: number;
  base: number;
  /** The two forms as they are in the solution: `CH₃COOH`, `CH₃COO⁻`. */
  acidForm: string;
  baseForm: string;
}

/** Moles one press adds, and the most of either that goes in. */
const DOSES = [0.01, 0.05];
const MOST = 0.3;

const mol = (n: number) => `${formatDecimal(n, 3).replace(/0$/, '')} mól`;
const ph = (n: number) => formatDecimal(n, 2);
/** A change in pH, from the two readings as they are printed. */
const change = (from: number, to: number) => {
  const moved = Math.round(to * 100) / 100 - Math.round(from * 100) / 100;
  return Math.abs(moved) < 0.005 ? '0,00' : printDecimal(moved, 2);
};

const ACT =
  'flex-1 rounded-lg bg-warm-700 px-2 py-2 text-sm font-semibold text-white transition-colors ' +
  'hover:bg-warm-800 pointer-coarse:min-h-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

export function BufferTest({ pKa, acid, base, acidForm, baseForm }: BufferTestProps) {
  // Running totals of what has gone in. The two neutralise each other, so what acts is the
  // difference between them.
  const [added, setAdded] = useKept('BufferTest.added', { HCl: 0, NaOH: 0 });
  const net = added.HCl - added.NaOH;
  const start = bufferAfter(pKa, acid, base, 0);
  const now = bufferAfter(pKa, acid, base, net);
  const water = waterAfter(net);
  const untouched = added.HCl === 0 && added.NaOH === 0;

  const add = (what: 'HCl' | 'NaOH', dose: number) =>
    setAdded((sums) =>
      sums[what] + dose > MOST + 1e-9
        ? sums
        : { ...sums, [what]: Math.round((sums[what] + dose) * 1000) / 1000 }
    );

  const both = added.HCl > 0 && added.NaOH > 0;
  const said = untouched
    ? 'Engu hefur verið bætt í.'
    : `Bætt í alls: ${[
        added.HCl > 0 && `${mol(added.HCl)} af HCl`,
        added.NaOH > 0 && `${mol(added.NaOH)} af NaOH`,
      ]
        .filter(Boolean)
        .join(' og ')}.${
        !both
          ? ''
          : Math.abs(net) < 1e-9
            ? ' Þau eyða hvort öðru alveg.'
            : ` Þau eyða hvort öðru og eftir standa ${mol(Math.abs(net))} af ${net > 0 ? 'HCl' : 'NaOH'}.`
      }`;

  const spent =
    now.base === 0
      ? 'Basinn er búinn. Stuðpúðinn tekur ekki við meira af H⁺ og sýra sem bætist við lækkar pH eins og í hreinu vatni.'
      : now.acid === 0
        ? 'Sýran er búin. Stuðpúðinn eyðir ekki meira af OH⁻ og basi sem bætist við hækkar pH eins og í hreinu vatni.'
        : null;

  return (
    <section
      data-buffer-test
      aria-label="Prófaðu stuðpúðann"
      className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3"
    >
      <h3 className="mb-1 text-lg font-bold text-warm-800 phone:text-base">Prófaðu stuðpúðann</h3>
      <p className="mb-4 text-sm text-warm-700 phone:mb-3">
        Hér er 1 L af sams konar stuðpúða og 1 L af hreinu vatni. Bættu sterkri sýru eða sterkum
        basa í: jafnmikið fer í hvora lausn.
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-2 phone:gap-4 phone-land:grid-cols-1">
        <div className="space-y-4 phone:space-y-3">
          <div className="grid grid-cols-2 gap-3 phone:gap-2">
            {(
              [
                { what: 'HCl', kind: 'Sterk sýra' },
                { what: 'NaOH', kind: 'Sterkur basi' },
              ] as const
            ).map(({ what, kind }) => (
              <div key={what}>
                <div className="mb-1 text-center text-sm font-semibold text-warm-800">
                  {kind}, {what}
                </div>
                <div className="flex flex-wrap gap-2 max-sm:flex-col">
                  {DOSES.map((dose) => (
                    <button
                      key={dose}
                      type="button"
                      onClick={() => add(what, dose)}
                      aria-disabled={added[what] + dose > MOST + 1e-9}
                      aria-label={`${kind}: + ${mol(dose)}`}
                      className={ACT}
                    >
                      + {mol(dose)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-warm-700" data-added>
              {said}
            </p>
            <button
              type="button"
              onClick={() => setAdded({ HCl: 0, NaOH: 0 })}
              aria-disabled={untouched}
              className="shrink-0 rounded-lg bg-warm-200 px-3 py-2 text-sm font-semibold text-warm-800 transition-colors hover:bg-warm-300 pointer-coarse:min-h-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            >
              Endurstilla
            </button>
          </div>

          <table className="w-full text-sm" data-readings>
            <thead>
              <tr className="border-b-2 border-warm-200">
                <td />
                <th
                  scope="col"
                  className="px-2 py-1 text-right font-bold"
                  style={{ color: CURVE_COLOR.buffer }}
                >
                  Stuðpúðinn
                </th>
                <th
                  scope="col"
                  className="py-1 pl-2 text-right font-bold"
                  style={{ color: CURVE_COLOR.water }}
                >
                  Hreint vatn
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: 'pH í byrjun', values: [ph(start.pH), ph(7)] },
                { name: 'pH nú', values: [ph(now.pH), ph(water)], strong: true },
                { name: 'Breyting', values: [change(start.pH, now.pH), change(7, water)] },
              ].map((row) => (
                <tr key={row.name} className="border-b border-warm-200 last:border-b-0">
                  <th scope="row" className="py-1.5 text-left font-normal text-warm-700">
                    {row.name}
                  </th>
                  {row.values.map((value, i) => (
                    <td
                      key={i}
                      className={`py-1.5 pl-2 text-right tabular-nums text-warm-900 ${row.strong ? 'text-lg font-bold' : ''} ${i === 0 ? 'pr-2' : ''}`}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <PHScale
            rows={[
              {
                name: 'Stuðpúðinn',
                color: CURVE_COLOR.buffer,
                from: start.pH,
                to: now.pH,
              },
              { name: 'Hreint vatn', color: CURVE_COLOR.water, from: 7, to: water },
            ]}
          />
        </div>

        <div className="space-y-4 phone:space-y-3">
          <Part heading="Hvað verður um stuðpúðann?">
            <div className="space-y-1.5" data-forms>
              <FormBar name={acidForm} role="sýran" kind="HA" moles={now.acid} of={acid + base} />
              <FormBar name={baseForm} role="basinn" kind="A" moles={now.base} of={acid + base} />
            </div>
            <ul className="mt-3 space-y-2 text-sm text-warm-800">
              <li>
                Sterk sýra gefur H⁺ og basinn tekur við því:{' '}
                <span className="block font-mono">
                  <EquationText equation={`${baseForm} + H⁺ → ${acidForm}`} />
                </span>
              </li>
              <li>
                Sterkur basi gefur OH⁻ og sýran eyðir því:{' '}
                <span className="block font-mono">
                  <EquationText equation={`${acidForm} + OH⁻ → ${baseForm} + H₂O`} />
                </span>
              </li>
            </ul>
            {spent && (
              <p
                aria-live="polite"
                className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-sm text-blue-900"
                data-spent
              >
                {spent}
              </p>
            )}
          </Part>

          <Part heading="Stuðpúðageta">
            <CapacityCurve
              pKa={pKa}
              total={acid + base}
              start={start.pH}
              now={spent ? null : now.pH}
            />
            <p className="mt-2 text-sm text-warm-700">
              Hæð ferilsins segir hve mörg mmól af sterkri sýru eða sterkum basa þarf í 1 L til að
              breyta pH um {formatDecimal(CAPACITY_STEP, 1)}.{' '}
              {spent
                ? 'Nú er annað efnið búið og þá er stuðpúðinn ekki lengur á ferlinum.'
                : `Nú þarf um ${formatDecimal(capacityAt(pKa, acid + base, now.pH), 1)} mmól.`}{' '}
              Mest þarf þegar pH = pKa. Með meira af sýrunni og basanum yrði ferillinn hærri.
            </p>
          </Part>
        </div>
      </div>
    </section>
  );
}

function Part({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-warm-200 p-3 phone:p-2.5">
      <h4 className="mb-2 font-semibold text-warm-800">{heading}</h4>
      {children}
    </div>
  );
}

/** How much is left of one form: its name, a bar in its colour, and the moles. */
function FormBar({
  name,
  role,
  kind,
  moles,
  of,
}: {
  name: string;
  role: string;
  kind: 'HA' | 'A';
  moles: number;
  of: number;
}) {
  const { color, edge } = PARTICLE_COLOR[kind];
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm phone:grid-cols-[7.5rem_minmax(0,1fr)_4.25rem]">
      <span className="text-warm-800">
        <span className="font-semibold">{name}</span>, {role}
      </span>
      <span
        aria-hidden="true"
        className="block h-4 overflow-hidden rounded bg-warm-100"
        data-form={kind}
      >
        <span
          className="block h-full rounded border transition-all duration-300"
          style={{
            width: `${(100 * moles) / of}%`,
            backgroundColor: color,
            borderColor: edge,
            visibility: moles === 0 ? 'hidden' : undefined,
          }}
        />
      </span>
      <span className="text-right tabular-nums text-warm-900">{mol(moles)}</span>
    </div>
  );
}

const AXIS = '#57534e';
const GRID = '#e7e5e4';

/** The width a drawing is given, so that its text is drawn at its true size at every width. */
function useDrawingWidth() {
  const box = useRef<HTMLDivElement>(null);
  const width = Math.round(useContainerWidth(box) ?? 320);
  return { box, width };
}

/** Where each solution started on the pH scale and where it is now. */
function PHScale({ rows }: { rows: { name: string; color: string; from: number; to: number }[] }) {
  const { box, width } = useDrawingWidth();
  const left = 10;
  const right = width - 10;
  const at = (value: number) => left + ((right - left) * Math.min(14, Math.max(0, value))) / 14;
  const top = (row: number) => 18 + row * 40;
  const foot = top(rows.length - 1) + 14;
  return (
    <div ref={box}>
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${foot + 34}`}
        role="img"
        aria-label={`pH-kvarði. ${rows.map((r) => `${r.name}: úr ${ph(r.from)} í ${ph(r.to)}`).join('. ')}.`}
      >
        {[0, 2, 4, 6, 8, 10, 12, 14].map((tick) => (
          <g key={tick}>
            <line x1={at(tick)} x2={at(tick)} y1={4} y2={foot} stroke={GRID} />
            <text x={at(tick)} y={foot + 14} fontSize={12} textAnchor="middle" fill={AXIS}>
              {tick}
            </text>
          </g>
        ))}
        <text x={(left + right) / 2} y={foot + 30} fontSize={12} textAnchor="middle" fill={AXIS}>
          pH
        </text>
        {rows.map((row, i) => {
          const y = top(i) + 4;
          return (
            <g key={row.name} data-scale-row={row.name}>
              <line x1={left} x2={right} y1={y} y2={y} stroke="#a8a29e" strokeWidth={1.5} />
              <line
                x1={at(row.from)}
                x2={at(row.to)}
                y1={y}
                y2={y}
                stroke={row.color}
                strokeWidth={5}
              />
              <circle
                cx={at(row.from)}
                cy={y}
                r={5.5}
                fill="#fff"
                stroke={row.color}
                strokeWidth={2}
              />
              <circle cx={at(row.to)} cy={y} r={5} fill={row.color} />
            </g>
          );
        })}
      </svg>
      <Key
        items={[
          ...rows.map((r) => ({ name: r.name, mark: <Dot color={r.color} /> })),
          { name: 'í byrjun', mark: <Dot color={AXIS} hollow /> },
        ]}
      />
    </div>
  );
}

function Dot({ color, hollow = false }: { color: string; hollow?: boolean }) {
  return (
    <svg width={12} height={12} viewBox="0 0 12 12" aria-hidden="true">
      <circle cx={6} cy={6} r={4.5} fill={hollow ? '#fff' : color} stroke={color} strokeWidth={2} />
    </svg>
  );
}

function Key({ items }: { items: { name: string; mark: ReactNode }[] }) {
  return (
    <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-warm-700">
      {items.map(({ name, mark }) => (
        <li key={name} className="flex items-center gap-1.5">
          {mark}
          {name}
        </li>
      ))}
    </ul>
  );
}

/** The step between two marks on the capacity axis: three to five marks in all. */
const markStep = (top: number) => [0.5, 1, 2, 5, 10, 20].find((s) => top / s <= 4) ?? 50;

/** Buffer capacity against pH, with where this buffer started and where it is now. */
function CapacityCurve({
  pKa,
  total,
  start,
  now,
}: {
  pKa: number;
  total: number;
  start: number;
  /** Null once one of the two forms is used up: the mixture is off the curve then. */
  now: number | null;
}) {
  const { box, width } = useDrawingWidth();
  const height = 190;
  const pad = { top: 40, right: 12, bottom: 34, left: 34 };
  const peak = capacityAt(pKa, total, pKa);
  const step = markStep(peak);
  const topMark = Math.ceil(peak / step) * step;
  const [low, high] = [pKa - 3, pKa + 3];
  const x = (value: number) =>
    pad.left +
    ((width - pad.left - pad.right) * (Math.min(high, Math.max(low, value)) - low)) / (high - low);
  const y = (value: number) =>
    height - pad.bottom - ((height - pad.top - pad.bottom) * value) / topMark;
  const curve = Array.from({ length: 121 }, (_, i) => low + ((high - low) * i) / 120)
    .map((v, i) => `${i ? 'L' : 'M'}${x(v)} ${y(capacityAt(pKa, total, v))}`)
    .join(' ');
  const marks = Array.from({ length: Math.round(topMark / step) + 1 }, (_, i) => i * step);
  const whole = Array.from({ length: 15 }, (_, i) => i).filter((v) => v >= low && v <= high);

  return (
    <div ref={box}>
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={
          `Stuðpúðageta við hvert pH, mest við pKa = ${ph(pKa)}. ` +
          (now === null
            ? 'Stuðpúðinn er búinn.'
            : `Stuðpúðinn er við pH ${ph(now)}: ${formatDecimal(capacityAt(pKa, total, now), 1)} mmól.`)
        }
      >
        <rect
          x={x(pKa - 1)}
          y={pad.top}
          width={x(pKa + 1) - x(pKa - 1)}
          height={height - pad.top - pad.bottom}
          fill={CURVE_COLOR.buffer}
          opacity={0.1}
        />
        {marks.map((m) => (
          <g key={m}>
            <line x1={pad.left} x2={width - pad.right} y1={y(m)} y2={y(m)} stroke={GRID} />
            <text x={pad.left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" fill={AXIS}>
              {formatDecimal(m)}
            </text>
          </g>
        ))}
        {whole.map((v) => (
          <text
            key={v}
            x={x(v)}
            y={height - pad.bottom + 15}
            fontSize={12}
            textAnchor="middle"
            fill={AXIS}
          >
            {v}
          </text>
        ))}
        <text x={2} y={12} fontSize={12} fill={AXIS}>
          mmól sem breyta pH um {formatDecimal(CAPACITY_STEP, 1)} (í 1 L)
        </text>
        <text
          x={(pad.left + width - pad.right) / 2}
          y={height - 3}
          fontSize={12}
          textAnchor="middle"
          fill={AXIS}
        >
          pH
        </text>
        <line
          x1={x(pKa)}
          x2={x(pKa)}
          y1={pad.top - 4}
          y2={height - pad.bottom}
          stroke={AXIS}
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text x={x(pKa)} y={pad.top - 9} fontSize={12} textAnchor="middle" fill={AXIS}>
          pKa = {ph(pKa)}
        </text>
        <path d={curve} fill="none" stroke={AXIS} strokeWidth={2.5} />
        <circle
          cx={x(start)}
          cy={y(capacityAt(pKa, total, start))}
          r={5.5}
          fill="#fff"
          stroke={CURVE_COLOR.buffer}
          strokeWidth={2}
        />
        {now !== null && (
          <circle
            cx={x(now)}
            cy={y(capacityAt(pKa, total, now))}
            r={5}
            fill={CURVE_COLOR.buffer}
            data-capacity-now
          />
        )}
      </svg>
      <Key
        items={[
          { name: 'í byrjun', mark: <Dot color={CURVE_COLOR.buffer} hollow /> },
          ...(now === null ? [] : [{ name: 'nú', mark: <Dot color={CURVE_COLOR.buffer} /> }]),
          {
            name: 'pKa ± 1',
            mark: (
              <span
                aria-hidden="true"
                className="inline-block h-3 w-4 rounded-sm"
                style={{ backgroundColor: CURVE_COLOR.buffer, opacity: 0.2 }}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
