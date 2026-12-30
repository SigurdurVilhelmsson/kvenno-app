import { useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  InfoBox,
  PredictionStep,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import {
  anyTask,
  CountedSection,
  OneTask,
  RuleQuestion,
  type SectionProps,
  TeachingPage,
  Words,
} from '@shared/components/Sections';
import { nameMolecule } from '@shared/engine/iupac';
import { hydrogensOn, parseSmiles } from '@shared/engine/molecule';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  ADD_ITEMS,
  ADD_PREDICTION,
  ADD_SEARCH,
  ALAGNING_TITLE,
  ALKENES,
  degreeWord,
  LANDINGS,
} from '../data/alagning';
import { alkeneEnds, cationOf } from '../engine/addition';
import { addTask } from './addTask';
import { Cation } from './Cation';

const TASKS = ADD_ITEMS.map((item) => anyTask(addTask(item)));

/** Álagningarhvörf: which carbon of a double bond gets the hydrogen, and why. */
export function AlagningScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={ALAGNING_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Opening onDone={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

function Opening({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useKept('Opening.page', 0);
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

const PROPENE = parseSmiles('C=CC');
const PRODUCT = parseSmiles('CC(Br)C');

function Predict({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={
        <>
          <p className="text-sm text-warm-700">{ADD_PREDICTION.setup}</p>
          <div className="mt-2 flex items-center justify-center gap-2 font-bold text-warm-800">
            <div>
              <LineView mol={PROPENE} label="Própen" dots={false} />
            </div>
            <span>+ HBr</span>
          </div>
        </>
      }
      question={ADD_PREDICTION.question}
      options={ADD_PREDICTION.options.map(({ id, label }) => ({
        id,
        label: <Words text={String(label)} />,
      }))}
      outcome={ADD_PREDICTION.outcome}
      explanation={<Words text={ADD_PREDICTION.explanation} />}
      onDone={onDone}
    >
      <figure>
        <LineView mol={PRODUCT} label="2-brómprópan" dots={false} compact />
        <figcaption className="text-center text-xs text-warm-600">2-brómprópan</figcaption>
      </figure>
    </PredictionStep>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [alkene, setAlkene] = useKept('Search.alkene', ALKENES[0]);
  const [hydrogen, setHydrogen] = useKept<number | null>('Search.hydrogen', null);
  const [seen, setSeen] = useKept<ReadonlySet<string>>('Search.seen', new Set());
  const keyOf = (line: string, carbon: number) => `${line} ${carbon}`;
  const all = seen.size === LANDINGS.length;
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const pictureRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(all, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, pictureRef.current, questionRef.current],
    focus: null,
  }));
  const mol = parseSmiles(alkene);
  const cation = hydrogen === null ? null : cationOf(mol, hydrogen);
  const landing = LANDINGS.find((each) => each.alkene === alkene && each.hydrogen === hydrogen);
  return (
    <ExplorePage
      heading={ADD_SEARCH.heading}
      body={ADD_SEARCH.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="Alkeni"
            stacked
            columns={3}
            options={ALKENES.map((line) => ({
              value: line,
              text: (
                <span className="text-xs tracking-tight sm:text-sm">
                  {nameMolecule(parseSmiles(line)).name}
                </span>
              ),
            }))}
            value={alkene}
            onChoose={(next) => {
              if (next === alkene) return;
              setAlkene(next);
              setHydrogen(null);
            }}
          />
          <div
            ref={pictureRef}
            className="mt-2 grid h-32 grid-cols-2 items-center"
            data-alkene={alkene}
          >
            <LineView
              mol={mol}
              label={nameMolecule(mol).name}
              choose={alkeneEnds(mol)}
              chosen={hydrogen === null ? [] : [hydrogen]}
              onTap={(id) => {
                setHydrogen(id);
                setSeen((before) => new Set([...before, keyOf(alkene, id)]));
              }}
              carbonLabel={(id) =>
                `Setja H⁺ á kolefni ${id + 1}, sem hefur ${hydrogensOn(mol, id)} vetni`
              }
            />
            {cation && landing ? (
              <figure>
                <Cation compact {...cation} label={`${degreeWord(landing.degree)} katjón`} />
                <figcaption className="text-center text-sm font-semibold text-warm-800">
                  {degreeWord(landing.degree)} katjón
                </figcaption>
              </figure>
            ) : (
              <p className="text-center text-sm text-warm-600">Hvar á H⁺ að lenda?</p>
            )}
          </div>
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="pb-1 font-semibold">
                  Alkeni
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  H⁺ fer á
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  Katjón
                </th>
                <th scope="col" className="pb-1 font-semibold">
                  Myndefni
                </th>
              </tr>
            </thead>
            <tbody>
              {LANDINGS.map((each, index) => {
                const known = seen.has(keyOf(each.alkene, each.hydrogen));
                const first = index % 2 === 0;
                const pair = LANDINGS.filter((other) => other.alkene === each.alkene);
                const both = pair.every((other) => seen.has(keyOf(other.alkene, other.hydrogen)));
                return (
                  <tr
                    key={index}
                    className={`h-7 ${first ? 'border-t border-warm-200' : ''} ${
                      each === landing ? 'bg-orange-50' : ''
                    }`}
                  >
                    {first && (
                      <th
                        scope="rowgroup"
                        rowSpan={2}
                        className="bg-white pr-2 text-xs font-semibold text-warm-800"
                      >
                        {nameMolecule(parseSmiles(each.alkene)).name}
                      </th>
                    )}
                    <td className="font-semibold text-warm-800">{each.carbon}</td>
                    <td>{known ? degreeWord(each.degree) : '?'}</td>
                    <td>{both ? (each.main ? 'nær allt' : 'lítið sem ekkert') : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      }
    >
      {all && (
        <RuleQuestion
          boxRef={questionRef}
          question={ADD_SEARCH.question}
          rules={ADD_SEARCH.options}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={ADD_SEARCH.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Rules({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Tvö skref"
      onStart={onStart}
      words={
        <>
          <p>
            Tvítengið gefur H⁺ par úr <Words text="{π-tenginu}." /> Þá fær annað kolefnið vetni en
            hitt verður jákvætt hlaðið. Í seinna skrefinu gefur halíðjón eða vatn jákvætt hlaðna
            kolefninu par.
          </p>
          <InfoBox kind="remember">
            Vetnið fer á það kolefni í tvítenginu sem hefur fleiri vetni fyrir. Þá verður til
            stöðugri katjónin.
          </InfoBox>
        </>
      }
      beside={
        <>
          <InfoBox heading="Tvenns konar álagning">
            <table className="w-full text-left text-sm">
              <tbody>
                {[
                  { what: 'Alkeni + HX', makes: 'Halógenalkani' },
                  { what: 'Alkeni + H₂O, með H⁺', makes: 'Alkóhól' },
                ].map(({ what, makes }) => (
                  <tr key={what} className="border-t border-warm-200 first:border-0">
                    <th scope="row" className="py-1.5 pr-3 font-semibold text-warm-800">
                      {what}
                    </th>
                    <td className="py-1.5">{makes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </InfoBox>
          <InfoBox kind="watch">
            Vatn eitt sér hvarfast ekki við tvítengi. Sýra leggur til H⁺ og fær það aftur í lokin,
            svo hún er hvati.
          </InfoBox>
        </>
      }
    />
  );
}
