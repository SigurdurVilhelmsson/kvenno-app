import { useMemo, useRef, useState } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  PracticeFrame,
  PredictionStep,
  Segments,
  useExploreOnward,
  type PracticeRun,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { shuffleArray, useItemTop } from '@shared/utils';

import {
  bromide,
  LEIDIR_TITLE,
  PATH_ITEMS,
  PREDICTIONS,
  RATES,
  SEARCH_PAGE,
  type Path,
  type PathPrediction,
} from '../data/leidir';
import { ElectronScene } from './ElectronScene';
import {
  CountedSection,
  TeachingPage,
  usePerItem,
  verdictLines,
  type SectionProps,
} from './Section';
import { Words } from './Words';

/** SN1 og SN2: which of the two ways a substitution goes, and what decides it. */
export function LeidirScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={LEIDIR_TITLE}
      total={PATH_ITEMS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneChoice run={run} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  const next = () => setPage((n) => n + 1);
  return (
    <div ref={topRef}>
      {page < PREDICTIONS.length ? (
        <Predict key={PREDICTIONS[page].id} card={PREDICTIONS[page]} onDone={next} />
      ) : page === PREDICTIONS.length ? (
        <Search onDone={next} />
      ) : (
        <Rules onStart={onDone} />
      )}
    </div>
  );
}

function Predict({ card, onDone }: { card: PathPrediction; onDone: () => void }) {
  const [metyl, , , tert] = RATES;
  return (
    <PredictionStep
      setup={
        <>
          <p className="text-sm text-warm-700">
            <Words text={card.setup} />
          </p>
          <div className="mt-2 flex items-center justify-center gap-4">
            {[metyl, tert].map(({ groups, formula }) => (
              <ElectronScene key={formula} scene={bromide(groups)} scale={0.72} label={formula} />
            ))}
          </div>
        </>
      }
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={<Words text={card.explanation} />}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

const TOP = Math.log10(Math.max(...RATES.flatMap(({ sn1, sn2 }) => [sn1 ?? 1, sn2 ?? 1])));
const spaced = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, '\u2009');

/** `2 000 000`, or `< 1` below what was measured. */
const rateText = (value: number | null) => (value === null ? '< 1' : spaced(value));

/** One cell of the table: the number, and a bar as long as its logarithm. */
function Bar({ value }: { value: number | null }) {
  const width = value === null ? 0 : Math.max(2, (Math.log10(value) / TOP) * 100);
  return (
    <span className="block">
      <span className="block text-right text-xs font-semibold tabular-nums text-warm-800">
        {rateText(value)}
      </span>
      <span className="mt-0.5 block h-2.5 rounded-sm bg-warm-100">
        <span className="block h-full rounded-sm bg-blue-600" style={{ width: `${width}%` }} />
      </span>
    </span>
  );
}

const PATHS: readonly { id: Path; text: string }[] = [
  { id: 'sn2', text: 'Bein árás' },
  { id: 'sn1', text: 'Brómið fer fyrst' },
];

function Search({ onDone }: { onDone: () => void }) {
  const [groups, setGroups] = useState<0 | 1 | 2 | 3>(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set([0]));
  const all = seen.size === RATES.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(all, false);
  return (
    <ExplorePage
      heading={SEARCH_PAGE.heading}
      body={SEARCH_PAGE.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="CH₃-hópar á kolefninu"
            stacked
            columns={4}
            options={RATES.map((each) => ({ value: each.groups, text: String(each.groups) }))}
            value={groups}
            onChoose={(next) => {
              setGroups(next);
              setSeen((now) => new Set([...now, next]));
            }}
          />
          <div className="mt-2 flex h-32 items-center justify-center" data-groups={groups}>
            <ElectronScene scene={bromide(groups)} scale={0.8} label={RATES[groups].formula} />
          </div>
          <table className="mt-2 w-full table-fixed text-left text-sm">
            <caption className="sr-only">Hlutfallslegur hraði á hvorri leið</caption>
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="w-[36%] pb-1 font-semibold">
                  Efni
                </th>
                {PATHS.map(({ id, text }) => (
                  <th key={id} scope="col" className="pb-1 pl-2 text-right font-semibold">
                    {text}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RATES.map((row) => (
                <tr
                  key={row.formula}
                  className={`h-9 border-t border-warm-200 ${
                    row.groups === groups ? 'bg-orange-50' : ''
                  }`}
                >
                  <th scope="row" className="whitespace-nowrap font-semibold text-warm-800">
                    {row.formula}
                  </th>
                  {PATHS.map(({ id }) => (
                    <td key={id} className="pl-2">
                      {seen.has(row.groups) ? (
                        <Bar value={row[id]} />
                      ) : (
                        <span className="block text-right text-warm-500">?</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      <p className="mt-2 text-xs text-warm-600">{SEARCH_PAGE.scale}</p>
      {all && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={SEARCH_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const COMPARED: readonly { what: string; sn1: string; sn2: string }[] = [
  {
    what: 'Skref',
    sn1: 'Tvö: brómið fer, svo kemur nýi hópurinn',
    sn2: 'Eitt: allt gerist í einu',
  },
  { what: 'Milliefni', sn1: 'Katjón', sn2: 'Ekkert' },
  { what: 'Hraði', sn1: 'k[R–Br]', sn2: 'k[R–Br][OH⁻]' },
  { what: 'Gengur best', sn1: 'Á 3° kolefni', sn2: 'Á metýl og 1° kolefni' },
];

function Rules({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Tvær leiðir að sama myndefni"
      onStart={onStart}
      words={
        <>
          <p>
            S stendur fyrir skiptihvarf (e. substitution) og N fyrir kjarnsækið (e. nucleophilic).
            Talan segir hve margar agnir taka þátt í hæga skrefinu.
          </p>
          <InfoBox heading="1°, 2° og 3°">
            Kolefni er 1° ef eitt annað kolefni er tengt við það, 2° ef þau eru tvö og 3° ef þau eru
            þrjú.
          </InfoBox>
          <InfoBox kind="remember">
            <Words text="Pláss ræður SN2 og stöðug katjón ræður SN1. Á 2° kolefni geta báðar leiðir komið til greina." />
          </InfoBox>
        </>
      }
      beside={
        <InfoBox>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="pb-1" aria-label="Hvað er borið saman" />
                <th scope="col" className="pb-1 pr-2 text-base text-warm-800">
                  <Words text="SN1" />
                </th>
                <th scope="col" className="pb-1 text-base text-warm-800">
                  <Words text="SN2" />
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARED.map(({ what, sn1, sn2 }) => (
                <tr key={what} className="border-t border-warm-200 align-top">
                  <th scope="row" className="py-1.5 pr-2 font-semibold text-warm-700">
                    {what}
                  </th>
                  <td className="py-1.5 pr-2">
                    <Words text={sn1} />
                  </td>
                  <td className="py-1.5">
                    <Words text={sn2} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </InfoBox>
      }
    />
  );
}

const EMPTY: { picked: string | null; hint: boolean } = { picked: null, hint: false };

function OneChoice({ run }: { run: PracticeRun }) {
  const item = PATH_ITEMS[run.index];
  const [{ picked, hint }, change] = usePerItem(run.index, EMPTY);
  const [retries, setRetries] = useState(0);
  const controlRef = useRef<HTMLDivElement>(null);
  const { answered } = run;
  /** The answer may be shown: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);
  // The options come in a fresh order each time, unless they stand on a scale.
  const options = useMemo(
    () =>
      (item.inOrder ? item.options : shuffleArray([...item.options])).map(({ id, text }) => ({
        id,
        label: <Words text={text} />,
      })),
    [item]
  );
  const right = item.options.find(({ correct }) => correct)!;
  const chosen = item.options.find(({ id }) => id === picked);
  const mol = useMemo(() => (item.smiles ? parseSmiles(item.smiles) : null), [item]);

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
            <Words text={item.prompt} />
          </p>
          {mol && (
            <div className="mt-2">
              <LineView mol={mol} label={nameMolecule(mol).name} dots={false} />
            </div>
          )}
          {hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Words text={item.hint} />
            </p>
          )}
        </div>
      }
      control={
        <div ref={controlRef}>
          <OptionList
            label={item.prompt}
            options={options}
            selected={picked}
            onSelect={(id) => change({ picked: id })}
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
                      ? verdictLines(!run.isRight && `Rétt svar: ${right.text}`, right.why)
                      : chosen!.why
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
          onCheck={() => run.check(picked === right.id)}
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
