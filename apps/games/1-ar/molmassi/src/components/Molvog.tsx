import { useId, useLayoutEffect, useRef } from 'react';

import { BalanceView, LabAction, LabBench, LabField, LabRecord } from '@shared/components';
import { useKept } from '@shared/hooks';
import { parseStudentNumber, revealSpan, useArmedAfter } from '@shared/utils';

import {
  MOLES_TO_WEIGH,
  ONE_MOLE,
  SCALE_MAX_G,
  SCALE_SUBSTANCES,
  labGrams,
  molesOf,
  particleLine,
  readsOneMole,
  scaleMoles,
  shownAmu,
  shownCount,
  statusFor,
  weighed,
  type ScaleSubstance,
  type Weighing,
} from '../data/kanna';
import { PanPile } from './KannaViews';

type SubstanceId = ScaleSubstance['id'];

const substanceOf = (id: SubstanceId): ScaleSubstance =>
  SCALE_SUBSTANCES.find((substance) => substance.id === id)!;

interface Props {
  onDone: () => void;
}

/**
 * Mólvogin: the last step of Kanna. The shop's balance counted screws because
 * one screw's mass was known; this one counts particles the same way, and the
 * student weighs out a mole of two substances with it. The record then shows
 * the pattern part 1 builds on: a mole weighs as many grams as one particle
 * weighs in amu. Nothing is counted against the student and nothing is red.
 */
export function Molvog({ onDone }: Props) {
  const [substanceId, setSubstanceId] = useKept<SubstanceId>(
    'Molvog.substanceId',
    SCALE_SUBSTANCES[0].id
  );
  const [typed, setTyped] = useKept('Molvog.typed', '');
  /** What lies on the pan, g: nothing until the first weighing of a substance. */
  const [onPan, setOnPan] = useKept<number | null>('Molvog.onPan', null);
  const [refused, setRefused] = useKept('Molvog.refused', false);
  /** The weighing that was a mole, g, for each substance that has one. */
  const [moles, setMoles] = useKept<Partial<Record<SubstanceId, number>>>('Molvog.moles', {});
  /** Weighings of each substance that were not a mole, until one is. */
  const [misses, setMisses] = useKept<Partial<Record<SubstanceId, number>>>('Molvog.misses', {});
  const [weighings, setWeighings] = useKept('Molvog.weighings', 0);

  const substance = substanceOf(substanceId);
  const recorded = Object.keys(moles).length;
  const enough = recorded >= MOLES_TO_WEIGH;
  const armed = useArmedAfter(400, enough);

  const groupId = useId();
  const benchRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const forwardRef = useRef<HTMLButtonElement>(null);

  // After a weighing a phone shows what the balance said and Áfram under it,
  // with as much of the bench above as fits. Focus stays where it was: on
  // Vigta, or in the field after Enter.
  const shownWeighings = useRef(weighings);
  useLayoutEffect(() => {
    if (shownWeighings.current === weighings) return;
    shownWeighings.current = weighings;
    revealSpan(forwardRef.current, [benchRef.current, statusRef.current]);
  }, [weighings]);

  const choose = (id: SubstanceId) => {
    if (id === substanceId) return;
    setSubstanceId(id);
    setOnPan(null);
    setRefused(false);
    setTyped('');
  };

  const weigh = () => {
    const grams = weighed(parseStudentNumber(typed));
    setWeighings((n) => n + 1);
    if (!Number.isFinite(grams) || grams <= 0 || grams > SCALE_MAX_G) {
      setRefused(true);
      return;
    }
    setRefused(false);
    setOnPan(grams);
    if (readsOneMole(substance, grams)) {
      setMoles((have) => ({ ...have, [substance.id]: grams }));
      setMisses((have) => ({ ...have, [substance.id]: 0 }));
    } else if (moles[substance.id] === undefined) {
      setMisses((have) => ({ ...have, [substance.id]: (have[substance.id] ?? 0) + 1 }));
    }
  };

  const weighing: Weighing = refused
    ? { kind: 'refused' }
    : onPan === null
      ? { kind: 'none' }
      : {
          kind: 'weighed',
          substance,
          grams: onPan,
          recorded,
          misses: misses[substance.id] ?? 0,
        };

  const amount = onPan === null ? null : molesOf(substance, onPan);

  const apparatus = (
    <div>
      <div className="flex items-center justify-center gap-4 phone:gap-2">
        <BalanceView
          caption={substance.name}
          shown={onPan === null ? null : labGrams(onPan)}
          {...(onPan === null
            ? {}
            : substance.look === 'water'
              ? { onPan: 'water' as const }
              : {
                  load: <PanPile color={substance.look === 'dark' ? '#3b3733' : '#eceae7'} />,
                })}
        />
        <dl className="min-w-0 space-y-2 text-sm phone:space-y-1" data-scale-count>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-warm-600">
              Fjöldi móla
            </dt>
            <dd className="font-mono text-lg font-bold text-warm-900 phone:text-base" data-moles>
              {amount === null ? '—' : `${scaleMoles(amount)} mól`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-warm-600">
              Fjöldi einda
            </dt>
            <dd className="font-mono text-lg font-bold text-warm-900 phone:text-base" data-count>
              {amount === null ? '—' : `${shownCount(amount)} ${substance.particle.many}`}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-2 text-center text-sm text-warm-700" data-particle-line>
        {particleLine(substance)}
      </p>
    </div>
  );

  const controls = (
    <>
      <div>
        <div id={groupId} className="text-sm font-semibold text-warm-700">
          Efni
        </div>
        <div role="radiogroup" aria-labelledby={groupId} className="mt-1 grid grid-cols-2 gap-2">
          {SCALE_SUBSTANCES.map((option) => {
            const chosen = option.id === substanceId;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={chosen}
                onClick={() => choose(option.id)}
                className={`min-h-11 rounded-lg border-2 px-2 py-1.5 text-left text-sm font-semibold transition-colors ${
                  chosen
                    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                    : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                }`}
              >
                {option.name}
                <span className="block font-mono text-xs font-normal text-warm-600">
                  {option.formula}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <LabField label="Massi" unit="g" value={typed} onChange={setTyped} onEnter={weigh} />
      <LabAction onClick={weigh} disabled={typed.trim() === ''}>
        Vigta
      </LabAction>
    </>
  );

  const status = (
    <div
      ref={statusRef}
      role="status"
      className="rounded-xl border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
    >
      {statusFor(weighing)}
    </div>
  );

  const forward = (
    <button
      type="button"
      ref={forwardRef}
      disabled={!enough}
      onClick={armed(onDone)}
      className="w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 px-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Áfram
    </button>
  );

  return (
    <div ref={benchRef}>
      <LabBench
        task={
          <>
            Þessi vog telur eins og vogin í búðinni: hún sýnir líka fjölda móla og fjölda einda
            (atóma eða sameinda) í því sem á henni er.{' '}
            <strong>Vigtaðu {ONE_MOLE} mól af tveimur efnum.</strong> Prófaðu þig áfram.
          </>
        }
        apparatus={apparatus}
        controls={controls}
        feedback={status}
        actions={forward}
        record={
          <LabRecord
            rowHeading="Efni"
            columns={[
              { key: 'amu', label: 'Ein eind (amu)' },
              { key: 'grams', label: `${ONE_MOLE} mól (g)` },
            ]}
            rows={SCALE_SUBSTANCES.map((row) => {
              const grams = moles[row.id];
              return {
                key: row.id,
                label: (
                  <>
                    {row.name}, <span className="font-mono font-normal">{row.formula}</span>
                  </>
                ),
                cells:
                  grams === undefined
                    ? {}
                    : { amu: shownAmu(row.molarMass), grams: labGrams(grams) },
                current: row.id === substanceId,
              };
            })}
          />
        }
      />
    </div>
  );
}
