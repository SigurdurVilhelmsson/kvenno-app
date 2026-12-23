import { useLayoutEffect, useRef, useState } from 'react';

import { ActionButton, ResultScreen, SectionBar } from '@shared/components';
import {
  focusTarget,
  formatDecimal,
  revealSpan,
  useArmedAfter,
  useIsPhone,
  useIsWide,
  useItemTop,
  useScreenTop,
} from '@shared/utils';

import { LEVEL1_CHALLENGES, type Level1Challenge } from '../data';
import { BufferCapacityVisualization } from './BufferCapacityVisualization';

const TITLE = 'Stig 1: Hugmyndafræði';

/** Maximum molecules per species in the mixer. */
const MAX_MOLECULES = 30;

interface Level1Props {
  /**
   * Called as the result screen opens. It carries no count: nothing here is
   * graded, so the level cannot end wrong and the menu shows "Lokið".
   */
  onComplete: () => void;
  onBack: () => void;
}

/** Whether a mixture of `acid` and `base` molecules is inside a task's band. */
const inBand = (challenge: Level1Challenge, acid: number, base: number): boolean =>
  acid > 0 &&
  base > 0 &&
  base / acid >= challenge.targetRatioMin &&
  base / acid <= challenge.targetRatioMax;

/** Mixtures a task opens with when five of each would already be its answer. */
const OFF_TARGET = [
  { acid: 6, base: 2 },
  { acid: 2, base: 6 },
  { acid: 7, base: 4 },
];

/**
 * What the flask holds as a task opens: five of each, unless that is already on
 * target (pH = pKa), where it opens off target, a different way each time, so
 * there is always something to change.
 */
export function startMixture(index: number): { acid: number; base: number } {
  if (!inBand(LEVEL1_CHALLENGES[index], 5, 5)) return { acid: 5, base: 5 };
  const earlier = LEVEL1_CHALLENGES.slice(0, index).filter((c) => inBand(c, 5, 5)).length;
  return OFF_TARGET[earlier % OFF_TARGET.length];
}

const GREY =
  'flex-1 rounded-lg py-3 font-bold transition-colors pointer-coarse:min-h-11 phone:py-2';
const REMOVE = `${GREY} bg-warm-200 text-warm-800 hover:bg-warm-300 disabled:bg-warm-100 disabled:text-warm-400`;
const ADD = `${GREY} bg-warm-700 text-white hover:bg-warm-800 disabled:bg-warm-300`;

/**
 * Stig 1: what the ratio of base to acid does to a buffer's pH.
 *
 * A page to try things on (`docs/game-ux-standard.md`): six targets, each
 * reached by adding and removing molecules while the pH is shown live. Nothing
 * is checked and nothing is counted. The line where "Áfram" stands says how the
 * pH lies against the target, and the button opens once the mixture is on it.
 * No calculation is asked for here; that is Stig 2.
 */
export default function Level1({ onComplete, onBack }: Level1Props) {
  const [index, setIndex] = useState(0);
  const [mix, setMix] = useState(() => startMixture(0));
  const [done, setDone] = useState(false);
  const phone = useIsPhone();
  const wide = useIsWide();

  const challenge = LEVEL1_CHALLENGES[index];
  const { acid, base } = mix;
  const isLast = index === LEVEL1_CHALLENGES.length - 1;

  // With one of the pair missing the mixture is not a buffer, and
  // Henderson-Hasselbalch says nothing about its pH.
  const missing = acid === 0 || base === 0;
  const ratio = missing ? null : base / acid;
  const pH = ratio === null ? null : challenge.pKa + Math.log10(ratio);
  const reached = inBand(challenge, acid, base);
  const target = formatDecimal(challenge.targetPH, 2);
  const shown = pH === null ? '–' : formatDecimal(pH, 2);

  // The level opens with its heading focused: the menu card that opened it has gone.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    focusTarget(headingRef.current);
  }, []);
  // "Áfram" stands under the flask: the new task from its start, at any width.
  const taskRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  // The result opens at its top with its heading focused, and so does a new round.
  useScreenTop(done, { anyWidth: true });
  // On target the line above "Áfram" grows, which can push the button under a
  // small phone's screen: the mixture through "Áfram", by the least move.
  const mixerRef = useRef<HTMLDivElement>(null);
  const forwardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reached) revealSpan(forwardRef.current, [mixerRef.current]);
  }, [reached]);
  // A tap that put the mixture on target must not also press the "Áfram" it enabled.
  const armed = useArmedAfter(400, `${index}:${reached}`);

  const change = (species: 'acid' | 'base', by: 1 | -1) =>
    setMix((m) => ({
      ...m,
      [species]: Math.max(0, Math.min(MAX_MOLECULES, m[species] + by)),
    }));

  const forward = () => {
    if (!reached) return;
    if (isLast) {
      setDone(true);
      onComplete();
      return;
    }
    setIndex(index + 1);
    setMix(startMixture(index + 1));
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
        <ResultScreen
          title={TITLE}
          onMenu={onBack}
          onAgain={() => {
            setDone(false);
            setIndex(0);
            setMix(startMixture(0));
          }}
        >
          Hlutfallið [Basi]/[Sýra] ræður pH stuðpúðans. Í stigi 2 reiknar þú það.
        </ResultScreen>
      </div>
    );
  }

  const total = acid + base;
  const acidShare = total > 0 ? (acid / total) * 100 : 50;

  const task = (
    <div ref={taskRef} className="rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
      <h2
        ref={headingRef}
        data-item-start
        tabIndex={-1}
        className="text-xl font-bold text-warm-800 outline-none phone:text-base"
      >
        {challenge.system}
      </h2>
      <p className="mb-3 mt-1 text-warm-700 phone:mb-2 phone:mt-0 phone:text-sm">
        {challenge.context}
      </p>
      <dl className="grid grid-cols-2 gap-3 phone:gap-1.5">
        {[
          { label: 'pKa', value: formatDecimal(challenge.pKa, 2) },
          { label: 'Markmiðs-pH', value: target },
        ].map((d) => (
          <div
            key={d.label}
            className="rounded-lg bg-warm-50 p-3 text-center phone:flex phone:flex-wrap phone:items-baseline phone:justify-between phone:gap-x-2 phone:px-2 phone:py-1 phone:text-left"
          >
            <dt className="text-xs text-warm-600">{d.label}</dt>
            <dd className="text-lg font-bold text-warm-800 phone:text-sm">{d.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );

  // What the mixture reads now: its pH and its ratio, side by side above the buttons.
  const readout = (
    <div className="mb-4 grid grid-cols-2 gap-3 phone:mb-3 phone:gap-2" data-readout>
      <div className="rounded-lg bg-warm-100 p-3 text-center phone:p-2">
        <div className="text-sm text-warm-600 phone:text-xs">Núverandi pH</div>
        <div className="text-2xl font-bold text-warm-900 phone:text-xl" data-ph>
          {shown}
        </div>
      </div>
      <div className="rounded-lg bg-warm-100 p-3 text-center phone:p-2">
        <div className="text-sm text-warm-600 phone:text-xs">Hlutfall [Basi]/[Sýra]</div>
        <div className="text-2xl font-bold text-warm-900 phone:text-xl" data-ratio>
          {ratio === null ? '–' : formatDecimal(ratio, 2)}
        </div>
      </div>
    </div>
  );

  const controls = (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 phone:mb-3">
      {(
        [
          { id: 'acid', name: 'Sýra', tone: 'text-amber-800', count: acid, of: 'sýrusameind' },
          { id: 'base', name: 'Basi', tone: 'text-indigo-800', count: base, of: 'basasameind' },
        ] as const
      ).map((s) => (
        <div key={s.id}>
          <div className={`mb-2 text-center font-bold phone:mb-1 ${s.tone}`}>{s.name}</div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => change(s.id, -1)}
              disabled={s.count === 0}
              aria-label={`Fjarlægja ${s.of}`}
              className={REMOVE}
            >
              − Fjarlægja
            </button>
            <button
              type="button"
              onClick={() => change(s.id, 1)}
              disabled={s.count >= MAX_MOLECULES}
              aria-label={`Bæta við ${s.of}`}
              className={ADD}
            >
              + Bæta við
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  // Where "Áfram" stands: how the pH lies against the target, and once the
  // mixture is on it, what that shows.
  const status = (
    <div
      role="status"
      className="mb-3 rounded-lg border-2 border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 phone:p-2.5"
    >
      {missing
        ? 'Þetta er ekki stuðpúði: hann þarf bæði sýru og basa.'
        : reached
          ? // Whole molecules cannot always land on the target itself.
            `${shown === target ? 'Markmiðinu er náð.' : `Markmiðinu er náð: pH er ${shown}, nógu nálægt ${target}.`} ${challenge.explanation}`
          : pH !== null && pH < challenge.targetPH
            ? `pH er of lágt: markmiðið er ${target}.`
            : `pH er of hátt: markmiðið er ${target}.`}
    </div>
  );

  const forwardRow = (
    <div ref={forwardRef} className="flex">
      <ActionButton onClick={armed(forward)} disabled={!reached}>
        Áfram
      </ActionButton>
    </div>
  );

  // What the student works: the readout, the buttons that change it, the line
  // that says how it lies and the way on, named as one group for a screen reader.
  const mixer = (
    <div ref={mixerRef} role="group" aria-label="Blandan">
      {readout}
      {controls}
      {status}
      {forwardRow}
    </div>
  );

  // The molecules themselves, and the share of each as one bar.
  const flask = (
    <div data-flask>
      <div className="mb-4 phone:mb-3">
        <div className="flex h-8 overflow-hidden rounded-lg border-2 border-warm-300 phone:h-6">
          <div
            className="flex items-center justify-center bg-amber-700 text-xs font-bold text-white transition-all duration-300"
            style={{ width: `${acidShare}%` }}
          >
            {acidShare > 15 && acid}
          </div>
          <div
            className="flex items-center justify-center bg-indigo-600 text-xs font-bold text-white transition-all duration-300"
            style={{ width: `${100 - acidShare}%` }}
          >
            {100 - acidShare > 15 && base}
          </div>
        </div>
        <div className="mt-1 flex justify-between text-xs text-warm-600">
          <span>Sýra (HA)</span>
          <span>Basi (A⁻)</span>
        </div>
      </div>
      {(
        [
          {
            id: 'acid',
            name: challenge.acidName,
            count: acid,
            mark: 'HA',
            head: 'text-amber-800',
            chip: 'bg-amber-100 text-amber-900',
            box: 'bg-amber-50',
            dot: 'bg-amber-700',
          },
          {
            id: 'base',
            name: challenge.baseName,
            count: base,
            mark: 'A⁻',
            head: 'text-indigo-800',
            chip: 'bg-indigo-100 text-indigo-900',
            box: 'bg-indigo-50',
            dot: 'bg-indigo-600',
          },
        ] as const
      ).map((s) => (
        <div key={s.id} className="mb-3 last:mb-0 phone:mb-2">
          <div className="mb-1 flex items-center justify-between">
            <span className={`font-bold ${s.head}`}>{s.name}</span>
            <span className={`rounded px-2 py-0.5 font-mono text-sm ${s.chip}`}>
              Fjöldi: {s.count}
            </span>
          </div>
          <div
            className={`flex min-h-[52px] flex-wrap gap-1.5 rounded-lg p-2 phone:min-h-11 ${s.box}`}
          >
            {Array.from({ length: s.count }).map((_, i) => (
              <div
                key={i}
                className={`animate-fade-in flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ${s.dot}`}
              >
                {s.mark}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const keyIdea = (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 phone:p-3">
      <h3 className="mb-2 font-bold text-blue-900 phone:mb-1">Lykilhugmynd:</h3>
      <ul className="space-y-1 text-sm text-blue-900">
        <li>• pH = pKa þegar [Basi] = [Sýra]</li>
        <li>• Meira af basa gefur hærra pH</li>
        <li>• Meira af sýru gefur lægra pH</li>
      </ul>
    </div>
  );

  const card = 'rounded-xl bg-white p-4 shadow-lg sm:p-6 phone:p-3';

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8 phone:p-3">
      <div className="mx-auto max-w-6xl">
        <SectionBar
          title={TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: LEVEL1_CHALLENGES.length }}
        />

        {wide ? (
          // The flask beside what changes it, so the pH, the buttons and "Áfram"
          // show together on a laptop.
          <div className="grid grid-cols-2 items-start gap-6">
            <div className="space-y-4">
              {task}
              <div className={card}>
                <h3 className="mb-3 text-center font-bold text-warm-800">Þinn stuðpúði</h3>
                {flask}
              </div>
            </div>
            <div className="space-y-4">
              <div className={card}>{mixer}</div>
              {keyIdea}
            </div>
          </div>
        ) : (
          <div className="space-y-4 phone:space-y-3">
            {task}
            <div className={card}>
              <h3 className="mb-3 text-center font-bold text-warm-800 phone:sr-only">
                Þinn stuðpúði
              </h3>
              {/* On a phone the pH, the buttons and "Áfram" come first, the molecules
                  after them, since the picture restates what the numbers show. */}
              {!phone && flask}
              <div className={phone ? '' : 'mt-4'}>{mixer}</div>
              {phone && <div className="mt-4">{flask}</div>}
            </div>
            {keyIdea}
          </div>
        )}

        {/* The mixture as a buffer: what adding strong acid or base does to its pH. */}
        <div className="mt-6 phone:mt-3">
          <BufferCapacityVisualization
            pKa={challenge.pKa}
            acidConc={acid * 0.01}
            baseConc={base * 0.01}
            totalConc={(acid + base) * 0.01}
            acidName={challenge.acidName}
            baseName={challenge.baseName}
            showAdditionSim={true}
          />
        </div>

        <div className="mt-6 rounded-lg bg-warm-100 p-6 phone:mt-3 phone:p-3">
          <h3 className="mb-3 text-lg font-bold phone:mb-2 phone:text-base">Hvað ertu að læra?</h3>
          <div className="grid gap-4 text-sm md:grid-cols-3 phone:gap-2">
            <div className="rounded bg-white p-3">
              <div className="mb-1 font-bold">1. Samsetning stuðpúða</div>
              <p className="text-warm-600">Stuðpúði þarf BÆÐI veika sýru og samoka basa hennar</p>
            </div>
            <div className="rounded bg-white p-3">
              <div className="mb-1 font-bold">2. Hlutfall skiptir máli</div>
              <p className="text-warm-600">Hlutfall [Basi]/[Sýra] ákvarðar pH stuðpúðans</p>
            </div>
            <div className="rounded bg-white p-3">
              <div className="mb-1 font-bold">3. pKa er miðpunktur</div>
              <p className="text-warm-600">Þegar pH = pKa, þá er jafnt af sýru og basa</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
