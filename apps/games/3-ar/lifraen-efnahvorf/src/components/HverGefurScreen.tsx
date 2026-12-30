import { useMemo, useRef } from 'react';

import {
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  PracticeFrame,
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

import {
  HINT,
  HVER_GEFUR_TITLE,
  MARKED_ITEMS,
  REASONS,
  reasonSlip,
  type Reason,
} from '../data/hverGefur';
import { BROMOETHANE, HYDROXIDE, PROPENE, TERT_BUTYL_CATION } from '../data/scenes';
import type { Scene } from '../engine/push';
import { sceneInWords } from '../engine/sceneWords';
import { ElectronScene } from './ElectronScene';

/** Kjarnsækin og rafsækin efni: what a marked atom or bond does with electrons, and why. */
export function HverGefurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={HVER_GEFUR_TITLE}
      total={MARKED_ITEMS.length}
      opening={(onDone) => <Page onStart={onDone} />}
    >
      {(run) => <OneMark run={run} />}
    </CountedSection>
  );
}

const EXAMPLES: readonly { title: string; ways: { scene: Scene; text: string }[] }[] = [
  {
    title: 'Kjarnsækið efni gefur par',
    ways: [
      { scene: HYDROXIDE, text: 'úr ótengdu pari, eins og í OH⁻' },
      { scene: PROPENE, text: 'úr π-tengi, eins og í própeni' },
    ],
  },
  {
    title: 'Rafsækið efni tekur við pari',
    ways: [
      { scene: TERT_BUTYL_CATION, text: 'ef atóm er jákvætt hlaðið' },
      { scene: BROMOETHANE, text: 'ef atóm er δ+, eins og C við Br' },
    ],
  },
];

function Page({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Annar gefur, hinn tekur við"
      onStart={onStart}
      words={
        <>
          <p>
            Nýtt tengi myndast þegar eitt atóm leggur til báðar rafeindirnar. Efnið sem gefur parið
            er <strong>kjarnsækið</strong>: það sækir í jákvæða hleðslu, eins og kjarnar bera. Efnið
            sem tekur við parinu er <strong>rafsækið</strong>: það sækir í rafeindir.
          </p>
          <InfoBox kind="remember">
            Kjarnsækið efni á ótengt rafeindapar eða π-tengi. Rafsækið efni er jákvætt hlaðið eða
            δ+. Atóm er δ+ þegar rafneikvæðari nágranni dregur til sín rafeindirnar í tenginu.
          </InfoBox>
          <InfoBox kind="watch">
            Ótengd pör eru oft ekki teiknuð og þá þarf að telja. Óhlaðið nitur með þrjú tengi á eitt
            ótengt par, súrefni með tvö tengi á tvö og halógen með eitt tengi á þrjú.
          </InfoBox>
        </>
      }
      beside={EXAMPLES.map(({ title, ways }) => (
        <InfoBox key={title} heading={title}>
          <div className="grid grid-cols-2 gap-2">
            {ways.map(({ scene, text }) => (
              <figure key={text} className="flex flex-col justify-between">
                <div className="flex grow items-center justify-center">
                  <ElectronScene scene={scene} scale={0.62} label={sceneInWords(scene)} />
                </div>
                <figcaption className="mt-1 text-center text-xs text-warm-700">{text}</figcaption>
              </figure>
            ))}
          </div>
        </InfoBox>
      ))}
    />
  );
}

const EMPTY: { picked: Reason | null; hint: boolean } = { picked: null, hint: false };

function OneMark({ run }: { run: PracticeRun }) {
  const item = MARKED_ITEMS[run.index];
  const [{ picked, hint }, change] = usePerItem(run.index, EMPTY);
  const [retries, setRetries] = useKept('OneMark.retries', 0);
  const controlRef = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => REASONS.map(({ id, text }) => ({ id, label: <Words text={text} /> })),
    []
  );
  const phone = useIsPhone();
  const { answered } = run;
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);
  const right = REASONS.find(({ id }) => id === item.answer)!.text;
  const what = 'bond' in item.mark ? 'Merkt er tengi.' : 'Merkt er atóm.';

  return (
    <PracticeFrame
      itemKey={String(run.index)}
      answered={answered}
      retries={retries}
      retryFocus={() =>
        controlRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? null
      }
      prompt={
        <div data-item={item.id}>
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            Gefur merkti staðurinn par eða tekur við því?
          </p>
          <p className="mt-1 text-sm text-warm-700">
            {item.name}. <span className="phone:sr-only">{what}</span>
          </p>
          <div className="mt-3 flex min-h-40 items-center justify-center phone:min-h-0">
            <ElectronScene
              scene={item.scene}
              scale={phone ? 0.75 : 1}
              marked={item.mark}
              hidePairs={!out}
              partial={out ? item.partial : undefined}
              label={sceneInWords(item.scene, out)}
            />
          </div>
          {!out && (
            <p className="mt-2 text-center text-xs text-warm-600">
              Ótengd pör eru ekki teiknuð hér.
            </p>
          )}
          {hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Words text={HINT} />
            </p>
          )}
        </div>
      }
      control={
        <div ref={controlRef}>
          <OptionList
            label="Hvað gerir merkti staðurinn?"
            options={options}
            selected={picked}
            onSelect={(id) => change({ picked: id as Reason })}
            disabled={answered}
          />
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
                      ? verdictLines(!run.isRight && `Rétt svar: ${right}`, item.why)
                      : reasonSlip(item, picked!)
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
          onCheck={() => run.check(picked === item.answer)}
          onRetry={() => {
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={picked !== null}
          secondary={hint ? undefined : <HintButton onClick={() => change({ hint: true })} />}
        />
      }
    />
  );
}
