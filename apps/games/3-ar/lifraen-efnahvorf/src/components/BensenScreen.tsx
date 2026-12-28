import { useRef, useState } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  InfoBox,
  OptionList,
  PredictionStep,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { parseSmiles } from '@shared/engine/molecule';
import { useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  BENSEN_TITLE,
  NITRATIONS,
  PLACE_WORDS,
  REAGENTS,
  RING_ITEMS,
  RING_PREDICTION,
  RING_SEARCH,
} from '../data/bensen';
import { groupsOn, placeFrom, ringOfSix, type Place } from '../engine/ring';
import { ringTask } from './ringTask';
import { CountedSection, TeachingPage, type SectionProps } from './Section';
import { anyTask, OneTask } from './Task';
import { Words } from './Words';

const TASKS = RING_ITEMS.map((item) => anyTask(ringTask(item)));

/** Hvörf á bensenhring: what comes on the ring, and where the groups on it send the next one. */
export function BensenScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={BENSEN_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState(0);
  const topRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  return (
    <div ref={topRef}>
      {page === 0 ? (
        <Predict onDone={() => setPage(1)} />
      ) : page === 1 ? (
        <Search onDone={() => setPage(2)} />
      ) : (
        <Rules onStart={onDone} />
      )}
    </div>
  );
}

const BENZENE = parseSmiles('c1ccccc1');
const BROMOBENZENE = parseSmiles('Brc1ccccc1');

function Predict({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={
        <>
          <p className="text-sm text-warm-700">
            <Words text={RING_PREDICTION.setup} />
          </p>
          <div className="mt-2 flex items-center justify-center gap-2 font-bold text-warm-800">
            <div>
              <LineView mol={BENZENE} label="Bensen" dots={false} compact />
            </div>
            <span>+ Br₂</span>
          </div>
        </>
      }
      question={RING_PREDICTION.question}
      options={RING_PREDICTION.options.map(({ id, label }) => ({
        id,
        label: <Words text={String(label)} />,
      }))}
      outcome={RING_PREDICTION.outcome}
      explanation={<Words text={RING_PREDICTION.explanation} />}
      onDone={onDone}
    >
      <div className="flex items-center justify-center gap-2 font-bold text-warm-800">
        <figure>
          <LineView mol={BROMOBENZENE} label="Brómbensen" dots={false} compact />
          <figcaption className="text-center text-xs font-normal text-warm-600">
            brómbensen
          </figcaption>
        </figure>
        <span>+ HBr</span>
      </div>
    </PredictionStep>
  );
}

const PLACES: readonly Place[] = ['orto', 'meta', 'para'];

/** Each place as one letter on its two carbons, or its one. */
function placeTags(smiles: string): Map<number, string> {
  const mol = parseSmiles(smiles);
  const [{ at }] = groupsOn(mol);
  return new Map(
    ringOfSix(mol).flatMap((carbon, index): [number, string][] =>
      index === at ? [] : [[carbon, placeFrom(at, index)[0]]]
    )
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [shown, setShown] = useState<string | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const all = seen.size === NITRATIONS.length;
  const option = RING_SEARCH.options.find(({ id }) => id === picked);
  const found = option !== undefined && option.reply === null;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const pictureRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(all, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, pictureRef.current, questionRef.current],
    focus: null,
  }));
  const now = NITRATIONS.find(({ group }) => group === shown);
  const inPlaces = (meta: boolean) =>
    NITRATIONS.filter(({ group, share }) => seen.has(group) && share.meta > 50 === meta);
  return (
    <ExplorePage
      heading={RING_SEARCH.heading}
      body={RING_SEARCH.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="Hópurinn sem er fyrir"
            stacked
            columns={4}
            options={NITRATIONS.map(({ group }) => ({ value: group, text: group }))}
            value={shown}
            onChoose={(next) => {
              setShown(next);
              setSeen((before) => new Set([...before, next]));
            }}
          />
          <div ref={pictureRef} className="mt-2 grid grid-cols-2 items-center gap-2">
            <div className="flex h-52 items-center justify-center" data-ring={shown ?? ''}>
              {now ? (
                <LineView
                  mol={parseSmiles(now.smiles)}
                  label={`Bensenhringur með ${now.group}`}
                  tags={placeTags(now.smiles)}
                  tagsSettled
                  compact
                />
              ) : (
                <LineView mol={BENZENE} label="Bensenhringur" dots={false} />
              )}
            </div>
            <dl className="space-y-2" aria-label="Hvar NO₂ lenti">
              {PLACES.map((place) => (
                <div key={place}>
                  <dt className="flex justify-between text-sm font-semibold text-warm-800">
                    {PLACE_WORDS[place]}
                    <span className="tabular-nums">{now ? `${now.share[place]} %` : '?'}</span>
                  </dt>
                  <dd className="mt-0.5 h-3 rounded-sm bg-warm-100">
                    <span
                      className="block h-full rounded-sm bg-blue-600"
                      style={{ width: `${now?.share[place] ?? 0}%` }}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <table className="mt-2 w-full table-fixed text-left text-sm">
            <caption className="sr-only">Hópar sem þú hefur prófað</caption>
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="pb-1 font-semibold">
                  Mest í ortó og para
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  Mest í meta
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="h-11 border-t border-warm-200 align-top font-semibold text-warm-800">
                {[false, true].map((meta) => (
                  <td
                    key={String(meta)}
                    className="pt-1.5"
                    data-sends={meta ? 'meta' : 'orto-para'}
                  >
                    {inPlaces(meta)
                      .map(({ group }) => group)
                      .join(', ')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      }
    >
      {all && (
        <div ref={questionRef} className="mt-3" data-question>
          <p className="font-bold text-warm-800">{RING_SEARCH.question}</p>
          <OptionList
            className="mt-2 space-y-2"
            label={RING_SEARCH.question}
            options={RING_SEARCH.options.map(({ id, text }) => ({ id, label: text }))}
            selected={picked}
            onSelect={setPicked}
          />
          <p className="mt-2 min-h-10 text-sm text-warm-700" aria-live="polite">
            {option?.reply}
          </p>
        </div>
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={RING_SEARCH.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const THREE: readonly { group: string; text: string }[] = [
  { group: 'Halógen', text: `${REAGENTS.Cl.with} með ${REAGENTS.Cl.catalyst}, eða Br₂ með AlBr₃` },
  { group: 'CH₃', text: `${REAGENTS['CH₃'].with} með ${REAGENTS['CH₃'].catalyst}` },
  { group: 'NO₂', text: `${REAGENTS['NO₂'].with} með ${REAGENTS['NO₂'].catalyst}` },
];

function Rules({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Rafsækið skiptihvarf"
      onStart={onStart}
      words={
        <>
          <p>
            <Words text="Hringurinn gefur rafsæknu efni par af {π-rafeindum} sínum. Vetni fer svo af sama kolefni og hringurinn verður aftur heill." />
          </p>
          <InfoBox heading="Þrjú hvörf sem þú þarft að þekkja">
            <table className="w-full text-left text-sm">
              <tbody>
                {THREE.map(({ group, text }) => (
                  <tr key={group} className="border-t border-warm-200 align-top first:border-0">
                    <th scope="row" className="py-1.5 pr-3 font-semibold text-warm-800">
                      {group}
                    </th>
                    <td className="py-1.5">{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs text-warm-600">
              Hvatinn gerir efnið nógu rafsækið. Það hegðar sér þá eins og Cl⁺, CH₃⁺ eða NO₂⁺.
            </p>
          </InfoBox>
        </>
      }
      beside={
        <>
          <InfoBox kind="remember">
            Hópurinn sem er fyrir ræður staðnum. Ef fyrsta atómið í honum hefur tvítengi við súrefni
            fer sá næsti í meta. Annars fer hann í ortó og para.
          </InfoBox>
          <InfoBox heading="Staðirnir á hringnum">
            <LineView
              mol={parseSmiles(NITRATIONS[0].smiles)}
              label="Bensenhringur með CH₃. Kolefnin næst hópnum eru ortó, þau næstu meta og kolefnið á móti er para."
              tags={placeTags(NITRATIONS[0].smiles)}
              tagsSettled
              compact
            />
            <p className="text-center text-xs text-warm-600">o er ortó, m er meta og p er para</p>
          </InfoBox>
        </>
      }
    />
  );
}
