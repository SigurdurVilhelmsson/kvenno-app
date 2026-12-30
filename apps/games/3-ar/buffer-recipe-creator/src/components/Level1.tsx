import { useLayoutEffect, useRef } from 'react';

import { ActionButton, InfoBox, ResultScreen, SectionBar } from '@shared/components';
import { PARTICLE_COLOR } from '@shared/components/ParticleBeaker';
import { tokenCss } from '@shared/components/Shaded';
import { useKept } from '@shared/hooks';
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
import { BufferTest } from './BufferTest';

const TITLE = '1. Hugmyndin';

/** Maximum molecules per species in the mixer. */
const MAX_MOLECULES = 30;

/** Moles one drawn ball stands for, in the litre the mixture is made up to. */
const PER_BALL = 0.01;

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
// At its limit a button stays focusable, so a keyboard user does not lose their place.
const AT_LIMIT = 'aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const REMOVE = `${GREY} bg-warm-200 text-warm-800 hover:bg-warm-300 ${AT_LIMIT}`;
const ADD = `${GREY} bg-warm-700 text-white hover:bg-warm-800 ${AT_LIMIT}`;

/**
 * Part 1: what the ratio of base to acid does to a buffer's pH.
 *
 * A page to try things on (`docs/game-ux-standard.md`): six targets, each
 * reached by adding and removing molecules while the pH is shown live. Nothing
 * is checked and nothing is counted. The line where "Áfram" stands says how the
 * pH lies against the target, and the button opens once the mixture is on it.
 * Then the buffer the student has made can be tried too (`BufferTest`).
 * No calculation is asked for here; that is part 2.
 */
export default function Level1({ onComplete, onBack }: Level1Props) {
  const [index, setIndex] = useKept('Level1.index', 0);
  const [mix, setMix] = useKept('Level1.mix', () => startMixture(0));
  const [done, setDone] = useKept('Level1.done', false);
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
          Hlutfallið [Basi]/[Sýra] og pKa ráða pH stuðpúðans. Í 2. hluta reiknar þú hlutfallið.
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
          { id: 'acid', name: 'Sýra', tone: 'text-blue-800', count: acid, of: 'sýrusameind' },
          { id: 'base', name: 'Basi', tone: 'text-green-800', count: base, of: 'basasameind' },
        ] as const
      ).map((s) => (
        <div key={s.id}>
          <div className={`mb-2 text-center font-bold phone:mb-1 ${s.tone}`}>{s.name}</div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => change(s.id, -1)}
              aria-disabled={s.count === 0}
              aria-label={`Fjarlægja ${s.of}`}
              className={REMOVE}
            >
              − Fjarlægja
            </button>
            <button
              type="button"
              onClick={() => change(s.id, 1)}
              aria-disabled={s.count >= MAX_MOLECULES}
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
        ? 'Þetta er ekki stuðpúði: hann þarf bæði sýru og basa. Hér er pH aðeins reiknað þegar bæði eru í blöndunni.'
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
      {reached && (
        <p className="mt-3 text-sm text-warm-700 phone:mt-2">
          Þú getur líka prófað stuðpúðann þinn hér fyrir neðan.
        </p>
      )}
    </div>
  );

  // The molecules themselves, and the share of each as one bar.
  const parts = [
    { id: 'acid', name: challenge.acidName, form: challenge.acidFormula, count: acid, mark: 'HA' },
    { id: 'base', name: challenge.baseName, form: challenge.baseFormula, count: base, mark: 'A⁻' },
  ].map((s, i) => ({
    ...s,
    ...PARTICLE_COLOR[i === 0 ? 'HA' : 'A'],
    head: i === 0 ? 'text-blue-800' : 'text-green-800',
    text: i === 0 ? 'text-blue-950' : 'text-green-950',
    share: i === 0 ? acidShare : 100 - acidShare,
  }));
  const flask = (
    <div data-flask>
      <p className="mb-3 text-sm text-warm-700 phone:mb-2">
        Hver kúla táknar {formatDecimal(PER_BALL)} mól í 1 L af lausn.
      </p>
      <div className="mb-4 phone:mb-3" aria-hidden="true">
        <div className="flex h-8 overflow-hidden rounded-lg border-2 border-warm-300 phone:h-6">
          {parts.map((s) => (
            <div
              key={s.id}
              className={`flex items-center justify-center text-xs font-bold transition-all duration-300 ${s.text}`}
              style={{ width: `${s.share}%`, backgroundColor: s.color }}
            >
              {s.share > 15 && s.count}
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-warm-600">
          <span>Sýran, HA</span>
          <span>Basinn, A⁻</span>
        </div>
      </div>
      {parts.map((s) => (
        <div key={s.id} className="mb-3 last:mb-0 phone:mb-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className={`font-bold ${s.head}`}>
              {s.name}, {s.form}
            </span>
            <span className="shrink-0 rounded bg-warm-100 px-2 py-0.5 text-sm text-warm-800">
              Fjöldi: {s.count}
            </span>
          </div>
          <div className="flex min-h-[52px] flex-wrap gap-1.5 rounded-lg bg-warm-50 p-2 phone:min-h-11">
            {Array.from({ length: s.count }).map((_, i) => (
              <div
                key={i}
                aria-hidden="true"
                className={`animate-fade-in flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${s.text}`}
                style={{ background: tokenCss(s.color), border: `1px solid ${s.edge}` }}
              >
                {s.mark}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // The rules the six tasks show, in one box. They stood in two until 2026-12-27.
  const remember = (
    <InfoBox kind="remember" level={3}>
      <ul className="list-disc space-y-1 pl-5">
        <li>Í stuðpúða er bæði veik sýra og samoka basi hennar.</li>
        <li>Þegar jafnmikið er af báðum er pH = pKa.</li>
        <li>Meira af basanum gefur hærra pH og meira af sýrunni gefur lægra pH.</li>
      </ul>
    </InfoBox>
  );

  // The buffer the student has made, to try. A changed mixture starts afresh.
  const test = reached && (
    <BufferTest
      key={`${index}:${acid}:${base}`}
      pKa={challenge.pKa}
      acid={acid * PER_BALL}
      base={base * PER_BALL}
      acidForm={challenge.acidFormula}
      baseForm={challenge.baseFormula}
    />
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
                <h3 className="mb-3 text-center font-bold text-warm-800">Stuðpúðinn þinn</h3>
                {flask}
              </div>
            </div>
            <div className="space-y-4">
              <div className={card}>{mixer}</div>
              {remember}
            </div>
          </div>
        ) : (
          <div className="space-y-4 phone:space-y-3">
            {task}
            <div className={card}>
              <h3 className="mb-3 text-center font-bold text-warm-800 phone:sr-only">
                Stuðpúðinn þinn
              </h3>
              {/* On a phone the pH, the buttons and "Áfram" come first, the molecules
                  after them, since the picture restates what the numbers show. */}
              {!phone && flask}
              <div className={phone ? '' : 'mt-4'}>{mixer}</div>
              {phone && <div className="mt-4">{flask}</div>}
            </div>
          </div>
        )}
        {/* One place in the tree for both layouts, so what has been added to the buffer
            stays when the window is resized or the tablet turned. */}
        {test && <div className="mt-6 phone:mt-3">{test}</div>}
        {!wide && <div className="mt-4 phone:mt-3">{remember}</div>}
      </div>
    </div>
  );
}
