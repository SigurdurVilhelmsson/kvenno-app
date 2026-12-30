import { useLayoutEffect, useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  InfoBox,
  PredictionStep,
  Segments,
  useExploreOnward,
} from '@shared/components';
import { ELEMENT_VISUALS } from '@shared/components/AnimatedMolecule/molecule.constants';
import {
  anyTask,
  CountedSection,
  OneTask,
  type SectionProps,
  TeachingPage,
  Words,
} from '@shared/components/Sections';
import { ball } from '@shared/components/Shaded';
import { useKept } from '@shared/hooks';
import { focusTarget, useItemTop } from '@shared/utils';

import {
  CHAIN_PAGE,
  LIGHT_PREDICTION,
  MONOMERS,
  POLYMER_PAGE,
  RADICAL_ITEMS,
  STAKEINDIR_TITLE,
  WANTED,
} from '../data/stakeindir';
import {
  formulaOf,
  meet,
  unitOf,
  type Meeting,
  type Partner,
  type Radical,
} from '../engine/radicals';
import { moleculeChoice } from './moleculeChoice';

const TASKS = RADICAL_ITEMS.map((item) => anyTask(moleculeChoice(item)));

/** Stakeindir og fjölliður: a chain of single electrons, and a molecule that grows by one. */
export function StakeindirScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={STAKEINDIR_TITLE}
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
  const next = () => setPage((n) => n + 1);
  return (
    <div ref={topRef}>
      {page === 0 ? (
        <Predict onDone={next} />
      ) : page === 1 ? (
        <Chain onDone={next} />
      ) : page === 2 ? (
        <Polymer onDone={next} />
      ) : (
        <Rules onStart={onDone} />
      )}
    </div>
  );
}

type Drawn = 'Cl•' | 'CH₃•' | 'Cl₂' | 'CH₄' | 'HCl' | 'CH₃Cl';

const METHYL = [
  { el: 'H', x: 0, y: -13 },
  { el: 'H', x: -12, y: 7 },
  { el: 'C', x: 0, y: 0 },
];
/** The atoms as touching balls, and where a single electron stands. */
const SHAPES: Record<Drawn, { atoms: { el: string; x: number; y: number }[]; dot?: number }> = {
  'Cl•': { atoms: [{ el: 'Cl', x: 0, y: 0 }], dot: 18 },
  'CH₃•': { atoms: [...METHYL, { el: 'H', x: 2, y: 12 }], dot: 15 },
  'Cl₂': {
    atoms: [
      { el: 'Cl', x: -10, y: 0 },
      { el: 'Cl', x: 10, y: 0 },
    ],
  },
  'CH₄': { atoms: [...METHYL, { el: 'H', x: 12, y: 7 }, { el: 'H', x: 0, y: 9 }] },
  HCl: {
    atoms: [
      { el: 'Cl', x: 0, y: 0 },
      { el: 'H', x: 15, y: 0 },
    ],
  },
  'CH₃Cl': { atoms: [...METHYL, { el: 'H', x: 2, y: 12 }, { el: 'Cl', x: 19, y: 0 }] },
};
const RADIUS: Record<string, number> = { H: 6.5, C: 10.5, Cl: 12.5 };

function Balls({ of, size = 56 }: { of: Drawn; size?: number }) {
  const { atoms, dot } = SHAPES[of];
  return (
    <svg
      viewBox="-30 -26 66 52"
      width={size * 1.27}
      height={size}
      role="img"
      aria-label={of}
      data-balls={of}
    >
      {atoms.map(({ el, x, y }, index) => (
        <circle key={index} cx={x} cy={y} r={RADIUS[el]} fill={ball(ELEMENT_VISUALS[el].color)} />
      ))}
      {dot !== undefined && <circle cx={dot} cy={0} r={3.2} className="fill-blue-700" />}
    </svg>
  );
}

function Predict({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={
        <>
          <p className="text-sm text-warm-700">
            <Words text={LIGHT_PREDICTION.setup} />
          </p>
          <div className="mt-2 flex items-center justify-center gap-4">
            {(['CH₄', 'Cl₂'] as const).map((each) => (
              <figure key={each} className="flex flex-col items-center">
                <Balls of={each} />
                <figcaption className="text-sm font-semibold text-warm-800">{each}</figcaption>
              </figure>
            ))}
          </div>
        </>
      }
      question={LIGHT_PREDICTION.question}
      options={LIGHT_PREDICTION.options}
      outcome={LIGHT_PREDICTION.outcome}
      explanation={<Words text={LIGHT_PREDICTION.explanation} />}
      onDone={onDone}
    >
      <div className="flex items-center justify-center gap-1" data-split>
        <Balls of="Cl•" />
        <Balls of="Cl•" />
      </div>
    </PredictionStep>
  );
}

const PARTNERS: readonly { value: Partner; text: string }[] = [
  { value: 'CH₄', text: 'CH₄' },
  { value: 'Cl₂', text: 'Cl₂' },
  { value: 'stakeind', text: 'Stakeind' },
];

const NOTE: Record<Meeting['kind'], string> = {
  framhald: 'Ný stakeind tekur við.',
  sama: 'Sömu efni koma út og fóru inn.',
  lok: 'Engin stakeind er eftir.',
};

interface Followed {
  radical: Radical | null;
  log: Meeting[];
}
const LIT: Followed = { radical: 'Cl•', log: [] };

function Chain({ onDone }: { onDone: () => void }) {
  const [{ radical, log }, setFollowed] = useKept<Followed>('Chain.followed', LIT);
  const made = log.flatMap((step) => step.made);
  const count = made.filter((each) => each === 'CH₃Cl').length;
  const [found, setFound] = useKept('Chain.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, true);
  const last = log[log.length - 1];
  // A press that ends the chain, or lights it again, takes its own button off the page. The one
  // that comes in its place takes the focus, unless the way on does.
  const pressRef = useRef<HTMLDivElement>(null);
  const ended = radical === null;
  const before = useRef(ended);
  useLayoutEffect(() => {
    if (before.current === ended) return;
    before.current = ended;
    if (!(ended && found)) focusTarget(pressRef.current?.querySelector('button'));
  }, [ended, found]);

  const take = (partner: Partner) => {
    if (!radical) return;
    const step = meet(radical, partner);
    if (step.kind === 'lok' && count >= WANTED) setFound(true);
    setFollowed({ radical: step.next, log: [...log, step] });
  };

  return (
    <ExplorePage
      heading={CHAIN_PAGE.heading}
      body={CHAIN_PAGE.body}
      view={
        <div ref={viewRef}>
          <div className="grid grid-cols-2 items-center gap-2 rounded-lg border border-warm-200 bg-warm-50 p-2">
            <figure
              className="flex h-24 flex-col items-center justify-center"
              data-radical={radical ?? ''}
            >
              {radical ? (
                <>
                  <Balls of={radical} size={64} />
                  <figcaption className="font-semibold text-warm-800">{radical}</figcaption>
                </>
              ) : (
                <figcaption className="text-center text-sm text-warm-700">
                  Engin stakeind eftir
                </figcaption>
              )}
            </figure>
            <div>
              <p className="text-sm font-semibold text-warm-800">CH₃Cl: {count}</p>
              <div className="flex h-16 flex-wrap content-start" aria-hidden="true">
                {made
                  .filter((each) => each === 'CH₃Cl')
                  .slice(0, 6)
                  .map((each, index) => (
                    <Balls key={index} of={each} size={30} />
                  ))}
              </div>
            </div>
          </div>
          <div ref={pressRef} className="mt-2">
            {radical ? (
              <Segments
                label="Stakeindin mætir"
                stacked
                columns={3}
                options={[...PARTNERS]}
                value={null}
                onChoose={take}
              />
            ) : (
              <button
                type="button"
                onClick={() => setFollowed(LIT)}
                className="mt-6 min-h-11 w-full rounded-lg border-2 border-warm-300 bg-white px-3 text-sm font-semibold text-warm-800 transition-colors hover:border-warm-400"
              >
                Kveikja aftur á ljósinu
              </button>
            )}
          </div>
          <div className="mt-2 min-h-12 text-sm" aria-live="polite" data-last-step>
            {last ? (
              <>
                <p className="font-semibold text-warm-800">{last.equation}</p>
                <p className="text-warm-700">
                  {!radical && !found && count < WANTED ? CHAIN_PAGE.tooSoon : NOTE[last.kind]}
                </p>
              </>
            ) : (
              <p className="font-semibold text-warm-800">Cl₂ → 2Cl•</p>
            )}
          </div>
        </div>
      }
    >
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={CHAIN_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const LONGEST = 4;
/** Links of each before the page says what they have in common. */
const ENOUGH = 2;

function Polymer({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useKept('Polymer.at', MONOMERS[0].id);
  const [links, setLinks] = useKept<Readonly<Record<string, number>>>('Polymer.links', {});
  const all = MONOMERS.every(({ id }) => (links[id] ?? 0) >= ENOUGH);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(all, false);
  const monomer = MONOMERS.find(({ id }) => id === at)!;
  const count = links[at] ?? 0;
  const full = count >= LONGEST;
  return (
    <ExplorePage
      heading={POLYMER_PAGE.heading}
      body={POLYMER_PAGE.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="Einliða"
            stacked
            columns={3}
            options={MONOMERS.map(({ id, name }) => ({
              value: id,
              text: <span className="text-xs tracking-tight sm:text-sm">{name}</span>,
            }))}
            value={at}
            onChoose={setAt}
          />
          <div className="mt-2 rounded-lg border border-warm-200 bg-warm-50 p-2">
            <p className="text-sm text-warm-700">
              Einliðan er{' '}
              <strong className="whitespace-nowrap text-warm-900">{formulaOf(monomer)}</strong>
            </p>
            <p
              className="mt-2 flex min-h-20 flex-wrap content-start items-center gap-y-1.5 text-base font-bold text-warm-900 phone:text-sm"
              data-chain={count}
            >
              <span className="px-1">R</span>
              {Array.from({ length: count }, (_, index) => (
                <span
                  key={index}
                  data-unit
                  className={`whitespace-nowrap rounded px-0.5 py-1 ${
                    index % 2 === 0 ? 'bg-sky-100' : 'bg-white'
                  }`}
                >
                  –{monomer.halves.join('–')}
                </span>
              ))}
              <span className="text-xl leading-none text-blue-700" title="Stök rafeind">
                •
              </span>
            </p>
          </div>
          <button
            type="button"
            aria-disabled={full}
            onClick={() => {
              if (!full) setLinks({ ...links, [at]: count + 1 });
            }}
            className={`mt-2 min-h-11 w-full rounded-lg border-2 px-3 text-sm font-semibold transition-colors ${
              full
                ? 'border-warm-200 bg-warm-100 text-warm-500'
                : 'border-warm-300 bg-white text-warm-800 hover:border-warm-400'
            }`}
          >
            Bæta við einliðu
          </button>
          <p className="mt-2 min-h-10 text-sm text-warm-700" aria-live="polite" data-named>
            {count >= ENOUGH && (
              <>
                Endurtekna einingin er{' '}
                <strong className="whitespace-nowrap">{unitOf(monomer)}</strong>. Efnið heitir{' '}
                {monomer.polymer} og er {monomer.use}.
              </>
            )}
          </p>
        </div>
      }
    >
      {all && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={POLYMER_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const STEPS: readonly { name: string; what: string; example: string }[] = [
  { name: 'Upphafsskref', what: 'Stakeindir verða til', example: 'Cl₂ → 2Cl•' },
  {
    name: 'Framhaldsskref',
    what: 'Ein hverfur og ný verður til',
    example: 'Cl• + CH₄ → HCl + CH₃•',
  },
  { name: 'Lokaskref', what: 'Tvær verða að engri', example: 'CH₃• + Cl• → CH₃Cl' },
];

function Rules({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Þrenns konar skref"
      onStart={onStart}
      words={
        <>
          <p>Til að þekkja skref í keðju telurðu stakeindirnar hvorum megin við örina.</p>
          <InfoBox>
            <ul className="divide-y divide-warm-200">
              {STEPS.map(({ name, what, example }) => (
                <li key={name} className="py-1.5">
                  <span className="font-semibold text-warm-800">{name}.</span> {what}.
                  <span className="block whitespace-nowrap font-semibold text-warm-800">
                    {example}
                  </span>
                </li>
              ))}
            </ul>
          </InfoBox>
        </>
      }
      beside={
        <>
          <InfoBox kind="remember">
            Stakeind er stöðugri eftir því sem fleiri kolefni eru við hliðina á kolefninu með stöku
            rafeindina:{' '}
            <span className="whitespace-nowrap font-semibold">3° &gt; 2° &gt; 1° &gt; metýl.</span>{' '}
            Röðin er sú sama og hjá katjónum.
          </InfoBox>
          <InfoBox heading="Fjölliðun">
            Einliða hefur tvítengi. Kolefnin tvö í því fara í keðjuna. Allt sem hangir á þeim helst
            þar og verður hliðarhópur.
          </InfoBox>
        </>
      }
    />
  );
}
