import { useRef } from 'react';

import {
  EquationText,
  FeedbackPanel,
  HintButton,
  InfoBox,
  PracticeActions,
  PracticeFrame,
  Segments,
  type PracticeRun,
} from '@shared/components';
import {
  CountedSection,
  type SectionProps,
  TeachingPage,
  usePerItem,
  verdictLines,
  Words,
} from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import { useIsPhone } from '@shared/utils';

import { ARROW_TASKS, arrowsRight, arrowSlip, ORVAR_TITLE } from '../data/orvar';
import { HYDROXIDE_BROMOMETHANE, moved } from '../data/scenes';
import { push, type Arrow, type Source } from '../engine/push';
import { sceneInWords } from '../engine/sceneWords';
import { ElectronScene } from './ElectronScene';

/** Sveigðar örvar: the student draws the arrows of a step, and sees what they do. */
export function OrvarScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={ORVAR_TITLE}
      total={ARROW_TASKS.length}
      opening={(onDone) => <Page onStart={onDone} />}
    >
      {(run) => <OneTask run={run} />}
    </CountedSection>
  );
}

const EXAMPLE: readonly Arrow[] = [
  { from: { atom: 'O' }, to: 'C' },
  { from: { bond: 'C-Br' }, to: 'Br' },
];

const STEPS = [
  { value: 0, text: 'Engin', says: 'Hvarfefnin: hýdroxíðjón og brómmetan.' },
  {
    value: 1,
    text: 'Ein',
    says: 'Parið frá súrefninu myndar nýtt tengi, en nú er kolefnið með fimm tengi. Það gengur ekki upp.',
  },
  {
    value: 2,
    text: 'Tvær',
    says: 'Seinni örin færir parið úr C–Br til brómsins. Kolefnið heldur fjórum tengjum og Br⁻ fer.',
  },
];

function Page({ onStart }: { onStart: () => void }) {
  const [step, setStep] = useKept('Page.step', 0);
  const arrows = EXAMPLE.slice(0, step);
  const made = push(HYDROXIDE_BROMOMETHANE, arrows);
  const after = step === 2 ? moved(made, { O: [81, 70], Br: [250, 70] }) : made;
  return (
    <TeachingPage
      heading="Ör er rafeindapar á ferð"
      onStart={onStart}
      words={
        <>
          <p>
            Sveigð ör sýnir hvert eitt rafeindapar fer. Hún byrjar þar sem parið er, á ótengdu pari
            eða í tengi og endar við atómið sem fær það.
          </p>
          <InfoBox kind="remember">
            Örin sýnir hvert rafeindirnar fara, ekki hvert atómin fara. Hún byrjar því aldrei á
            jákvæðri hleðslu.
          </InfoBox>
          <InfoBox kind="watch">
            Kolefni rúmar fjögur tengi og vetni eitt. Þegar þau fá nýtt tengi þarf gamalt að rofna
            um leið, nema atómið sé jákvætt hlaðið.
          </InfoBox>
        </>
      }
      beside={
        <InfoBox heading="Prófaðu: OH⁻ og CH₃Br">
          <Segments
            label="Örvar á myndinni"
            stacked
            options={STEPS.map(({ value, text }) => ({ value, text }))}
            value={step}
            onChoose={setStep}
          />
          <div className="mt-3 rounded-lg bg-white p-2">
            <ElectronScene
              scene={HYDROXIDE_BROMOMETHANE}
              arrows={arrows}
              label={sceneInWords(HYDROXIDE_BROMOMETHANE)}
            />
            <p className="my-1 text-center text-xs font-semibold text-warm-600">Eftir örvarnar</p>
            <ElectronScene scene={after} label={sceneInWords(after)} />
          </div>
          <p className="mt-2 min-h-16" aria-live="polite">
            <Words text={STEPS[step].says} />
          </p>
        </InfoBox>
      }
    />
  );
}

const EMPTY: { arrows: readonly Arrow[]; picked: Source | null; hint: boolean } = {
  arrows: [],
  picked: null,
  hint: false,
};

const sameArrow = (one: Arrow, other: Arrow) => JSON.stringify(one) === JSON.stringify(other);

function OneTask({ run }: { run: PracticeRun }) {
  const task = ARROW_TASKS[run.index];
  const [{ arrows, picked, hint }, change] = usePerItem(run.index, EMPTY);
  const [retries, setRetries] = useKept('OneTask.retries', 0);
  const sceneRef = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();
  const { answered } = run;
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);

  const pressAtom = (id: string) => {
    if (picked === null) {
      change({ picked: { atom: id } });
      return;
    }
    if ('atom' in picked && picked.atom === id) {
      change({ picked: null });
      return;
    }
    const drawn: Arrow = { from: picked, to: id };
    change({
      picked: null,
      arrows: arrows.some((arrow) => sameArrow(arrow, drawn)) ? arrows : [...arrows, drawn],
    });
  };
  const pressBond = (bond: string) =>
    change({
      picked: picked !== null && 'bond' in picked && picked.bond === bond ? null : { bond },
    });

  const shownArrows = out ? task.arrows : arrows;
  const made = push(task.scene, shownArrows);
  const after = out ? moved(made, task.after) : made;
  const status = picked
    ? 'Ýttu nú á atómið sem fær parið.'
    : arrows.length === 0
      ? 'Ýttu á staðinn þar sem parið er, svo á atómið sem fær það.'
      : 'Bættu við ör eða ýttu á Athuga.';

  return (
    <PracticeFrame
      itemKey={String(run.index)}
      answered={answered}
      retries={retries}
      retryFocus={() => sceneRef.current?.querySelector<HTMLElement>('[data-press-atom]') ?? null}
      prompt={
        <div data-item={task.id}>
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            Teiknaðu örvarnar sem gefa myndefnin
          </p>
          <p className="mt-1 text-sm text-warm-700">
            <Words text={task.setup} />
          </p>
          <p className="mt-2 rounded-lg bg-warm-50 px-3 py-2 text-center font-semibold text-warm-800 phone:text-sm">
            <EquationText equation={task.equation} />
          </p>
          {hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Words text={task.hint} />
            </p>
          )}
        </div>
      }
      control={
        <div>
          <ElectronScene
            rootRef={sceneRef}
            scene={task.scene}
            arrows={shownArrows}
            picked={picked}
            scale={answered && phone ? 0.8 : 1}
            label={sceneInWords(task.scene)}
            onAtom={answered ? undefined : pressAtom}
            onBond={answered ? undefined : pressBond}
          />
          {answered ? (
            <div className="mt-2 border-t border-warm-200 pt-1" data-after-arrows>
              <p className="mb-1 text-center text-xs font-semibold text-warm-600">
                {out ? 'Myndefnin' : 'Eftir örvarnar þínar'}
              </p>
              <ElectronScene scene={after} scale={phone ? 0.8 : 1} label={sceneInWords(after)} />
            </div>
          ) : (
            <div className="mt-2 flex min-h-11 items-center justify-between gap-2">
              <p className="text-sm text-warm-700" aria-live="polite" data-arrow-status>
                {status}
              </p>
              <button
                type="button"
                disabled={arrows.length === 0}
                onClick={() => change({ arrows: arrows.slice(0, -1), picked: null })}
                className="min-h-11 shrink-0 rounded-lg border-2 border-warm-200 bg-white px-3 text-sm font-semibold text-warm-700 transition-colors hover:border-warm-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Eyða síðustu ör
              </button>
            </div>
          )}
        </div>
      }
      verdict={
        answered ? (
          <FeedbackPanel
            key={run.attempts}
            feedback={{
              isCorrect: run.isRight,
              explanation: (
                <Words
                  text={
                    out
                      ? verdictLines(!run.isRight && 'Rétt svar: örvarnar á myndinni.', task.why)
                      : arrowSlip(task, arrows)
                  }
                />
              ),
            }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={() => {
            change({ picked: null });
            run.check(arrowsRight(task, arrows));
          }}
          onRetry={() => {
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={arrows.length > 0}
          secondary={hint ? undefined : <HintButton onClick={() => change({ hint: true })} />}
        />
      }
    />
  );
}
