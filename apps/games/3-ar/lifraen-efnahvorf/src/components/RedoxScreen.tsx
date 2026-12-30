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
import { CardPicture, Shadow, Tube } from '@shared/components/Shaded';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { useKept } from '@shared/hooks';
import { useItemTop, useRevealAfterCommit } from '@shared/utils';

import {
  GLASS_PREDICTION,
  GLASSES,
  LADDER,
  LADDER_PAGE,
  REDOX_ITEMS,
  REDOX_TITLE,
} from '../data/redox';
import { countBonds, treated } from '../engine/redox';
import { redoxTask } from './redoxTask';

const TASKS = REDOX_ITEMS.map((item) => anyTask(redoxTask(item)));

/** Oxun og afoxun: told apart by the carbon's bonds to O and H, and how far each agent goes. */
export function RedoxScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={REDOX_TITLE}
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
        <Ladder onDone={() => setPage(1)} />
      ) : page === 1 ? (
        <Predict onDone={() => setPage(2)} />
      ) : (
        <Rules onStart={onDone} />
      )}
    </div>
  );
}

const RUNGS = LADDER.map(({ smiles, carbon }) => {
  const mol = parseSmiles(smiles);
  return { mol, carbon, name: nameMolecule(mol).name, ...countBonds(mol, carbon) };
});

function Ladder({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useKept('Ladder.at', 0);
  const [seen, setSeen] = useKept<ReadonlySet<number>>('Ladder.seen', new Set([0]));
  const all = seen.size === RUNGS.length;
  const [found, setFound] = useKept('Ladder.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const pictureRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  useRevealAfterCommit(all, () => ({
    bottom: questionRef.current,
    tops: [viewRef.current, pictureRef.current, questionRef.current],
    focus: null,
  }));
  const rung = RUNGS[at];
  return (
    <ExplorePage
      heading={LADDER_PAGE.heading}
      body={LADDER_PAGE.body}
      view={
        <div ref={viewRef}>
          <Segments
            label="Efni"
            stacked
            columns={4}
            options={RUNGS.map(({ name }, index) => ({ value: index, text: name }))}
            value={at}
            onChoose={(next) => {
              setAt(next);
              setSeen((before) => new Set([...before, next]));
            }}
          />
          <div
            ref={pictureRef}
            className="mt-2 flex h-40 items-center justify-center"
            data-rung={rung.name}
          >
            <LineView
              mol={rung.mol}
              label={`${rung.name}, kolefni ${rung.carbon + 1} er merkt`}
              marked={new Set([rung.carbon])}
              hydrogens="drawn"
            />
          </div>
          <table className="mt-2 w-full table-fixed text-left text-sm">
            <thead>
              <tr className="text-xs text-warm-700">
                <th scope="col" className="pb-1 font-semibold">
                  Efni (merkta kolefnið)
                </th>
                <th scope="col" className="pb-1 text-center font-semibold">
                  Tengi við O
                </th>
                <th scope="col" className="pb-1 text-center font-semibold">
                  Tengi við H
                </th>
              </tr>
            </thead>
            <tbody>
              {RUNGS.map(({ name, oxygen, hydrogen }, index) => (
                <tr
                  key={name}
                  className={`h-8 border-t border-warm-200 ${index === at ? 'bg-orange-50' : ''}`}
                >
                  <th scope="row" className="font-semibold text-warm-800">
                    {name}
                  </th>
                  {[oxygen, hydrogen].map((count, column) => (
                    <td key={column} className="text-center tabular-nums">
                      {seen.has(index) ? count : '?'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    >
      {all && (
        <RuleQuestion
          boxRef={questionRef}
          question={LADDER_PAGE.question}
          rules={LADDER_PAGE.options}
          found={found}
          onFound={() => setFound(true)}
        />
      )}
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Words text={LADDER_PAGE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const ORANGE = '#ef8a1f';
const GREEN = '#3f9467';

/** Three tubes of dichromate, one alcohol in each. Once heated, two of them have turned green. */
function Glasses({ heated }: { heated: boolean }) {
  const colors = GLASSES.map(({ smiles }) =>
    heated && treated(parseSmiles(smiles), 'strong') ? GREEN : ORANGE
  );
  const words = colors.map((color) => (color === GREEN ? 'grænt' : 'appelsínugult'));
  return (
    <div data-heated={heated}>
      <CardPicture
        width={300}
        height={92}
        label={`Þrjú tilraunaglös með 1°, 2° og 3° alkóhóli. Í röð frá vinstri: ${words.join(', ')}.`}
      >
        {colors.map((color, index) => {
          const x = 36 + index * 100;
          return (
            <g key={index} data-color={color === GREEN ? 'green' : 'orange'}>
              <Shadow x={x + 14} y={88} width={34} />
              <Tube x={x} y={6} width={28} height={80} level={36} color={color} />
            </g>
          );
        })}
      </CardPicture>
      <div className="grid grid-cols-3">
        {GLASSES.map(({ degree, smiles }) => {
          const mol = parseSmiles(smiles);
          return (
            <figure key={degree} className="flex flex-col items-center justify-end">
              <LineView mol={mol} label={nameMolecule(mol).name} dots={false} compact />
              <figcaption className="text-sm font-semibold text-warm-800">{degree}°</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

function Predict({ onDone }: { onDone: () => void }) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">
            <Words text={GLASS_PREDICTION.setup} />
          </p>
          <div className="mx-auto mt-2 max-w-sm">
            <Glasses heated={revealed} />
          </div>
        </>
      )}
      question={GLASS_PREDICTION.question}
      options={GLASS_PREDICTION.options}
      outcome={GLASS_PREDICTION.outcome}
      explanation={<Words text={GLASS_PREDICTION.explanation} />}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

const PATHS: readonly { from: string; mild: string; strong: string }[] = [
  { from: '1° alkóhól', mild: 'Aldehýð', strong: 'Karboxýlsýra' },
  { from: '2° alkóhól', mild: 'Ketón', strong: 'Ketón' },
  { from: '3° alkóhól', mild: 'Ekkert', strong: 'Ekkert' },
  { from: 'Aldehýð', mild: 'Ekkert', strong: 'Karboxýlsýra' },
];

function Rules({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Hve langt gengur hvarfið?"
      onStart={onStart}
      words={
        <>
          <p>
            Oxari tekur vetni af kolefninu með súrefninu eða bætir á það súrefni. K₂Cr₂O₇ og KMnO₄
            eru sterkir oxarar. Mildur oxari stoppar við aldehýð.
          </p>
          <InfoBox heading="Oxun">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th scope="col" className="pb-1" aria-label="Efnið sem oxast" />
                  <th scope="col" className="pb-1 pr-2 text-warm-800">
                    Mildur oxari
                  </th>
                  <th scope="col" className="pb-1 text-warm-800">
                    Sterkur oxari
                  </th>
                </tr>
              </thead>
              <tbody>
                {PATHS.map(({ from, mild, strong }) => (
                  <tr key={from} className="border-t border-warm-200">
                    <th scope="row" className="py-1.5 pr-2 font-semibold text-warm-700">
                      {from}
                    </th>
                    <td className="py-1.5 pr-2">{mild}</td>
                    <td className="py-1.5">{strong}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </InfoBox>
        </>
      }
      beside={
        <>
          <InfoBox heading="Afoxun">
            <ul className="divide-y divide-warm-200">
              <li className="py-1.5">
                Sterkur afoxari breytir karboxýlsýru og aldehýði í 1° alkóhól og ketóni í 2°
                alkóhól.
              </li>
              <li className="py-1.5">
                H₂ með hvatanum Pt bætir vetni á tvítengi á milli kolefna. Úr alkena verður alkani.
              </li>
            </ul>
          </InfoBox>
          <InfoBox kind="remember">
            Við oxun fjölgar tengjum kolefnis við súrefni eða tengjum þess við vetni fækkar. Við
            afoxun er það öfugt.
          </InfoBox>
        </>
      }
    />
  );
}
