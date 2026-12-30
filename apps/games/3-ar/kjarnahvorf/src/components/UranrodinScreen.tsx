import {
  ExploreOnward,
  ExplorePage,
  PredictionPage,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { longName, nuclide, shortName, type Nuclide } from '@shared/engine/nuclei';
import { useKept } from '@shared/hooks';
import { counted } from '@shared/utils';

import {
  arrived,
  canTake,
  ENDASTOD,
  GOAL,
  LEID,
  NATURE,
  pathOf,
  protonsOff,
  START,
  URANRODIN_SUMMARY,
  URANRODIN_TITLE,
  VIEW,
  type Step,
} from '../data/uranrodin';
import { ALFA_COLOR, BETA_COLOR, KjarnaKort, type KortArrow } from './KjarnaKort';

/** Úranröðin: the student's own way from uranium to lead, and then the one in nature. */
export function UranrodinScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={URANRODIN_TITLE}
      summary={URANRODIN_SUMMARY}
      pages={[
        (next) => <Leid onDone={next} />,
        (next) => (
          <PredictionPage
            card={ENDASTOD}
            onDone={next}
            picture={(revealed) => (
              <RodKort
                path={pathOf(NATURE)}
                steps={NATURE}
                also={nuclide('Pb-208')}
                label={`Kort með leiðinni frá úrani-238 að blýi-206 í náttúrunni, átta alfasundranir og sex betasundranir. Blý-208 er merkt fyrir ofan endastöðina.${revealed ? ' Leiðin fer fram hjá því.' : ''}`}
              />
            )}
          />
        ),
      ]}
    />
  );
}

const COLOR: Record<Step, string> = { alfa: ALFA_COLOR, beta: BETA_COLOR };

/** The corner of the chart the series is in, with the path so far as arrows. */
function RodKort({
  path,
  steps,
  also,
  label,
}: {
  path: readonly Nuclide[];
  steps: readonly Step[];
  also?: Nuclide;
  label: string;
}) {
  const now = path.at(-1)!;
  const there = arrived(now);
  const arrows: KortArrow[] = steps.map((step, i) => ({
    from: path[i],
    to: path[i + 1],
    color: COLOR[step],
  }));
  return (
    <KjarnaKort
      {...VIEW}
      stepZ={4}
      stepN={8}
      // The page with three options under it has less room.
      height={also ? 252 : 300}
      arrows={arrows}
      marks={[
        { at: START, text: 'U-238', side: 'above' },
        { at: GOAL, filled: true, text: 'Pb-206', side: 'left', dy: also ? 5 : 0 },
        ...(also
          ? [{ at: also, filled: true, text: shortName(also), side: 'left' as const, dy: -5 }]
          : []),
        ...(there || steps.length === 0
          ? []
          : [
              {
                at: now,
                text: shortName(now),
                side: now.z < 80 ? ('below' as const) : ('right' as const),
              },
            ]),
      ]}
      label={label}
    />
  );
}

const BUTTON =
  'min-h-11 rounded-lg border-2 border-warm-300 bg-white px-1 text-sm font-semibold text-warm-800 transition-colors hover:border-kvenno-orange aria-disabled:opacity-40 aria-disabled:hover:border-warm-300 phone-land:text-xs';

function Leid({ onDone }: { onDone: () => void }) {
  const [steps, setSteps] = useKept<readonly Step[]>('Leid.steps', []);
  /** Once there, the way on stays, also when the student steps back to try another order. */
  const [found, setFound] = useKept('Leid.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const path = pathOf(steps);
  const now = path.at(-1)!;
  const count = (step: Step) => steps.filter((one) => one === step).length;

  const take = (step: Step) => {
    if (!canTake(now, step) || arrived(now)) return;
    const next = [...steps, step];
    setSteps(next);
    if (arrived(pathOf(next).at(-1)!)) setFound(true);
  };

  const name = longName(now);
  return (
    <ExplorePage
      heading={LEID.heading}
      body={LEID.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[19rem]">
          <RodKort
            path={path}
            steps={steps}
            label={`Kort með úrani-238 efst til hægri og blýi-206 neðst til vinstri. Leiðin er komin að ${shortName(now)} eftir ${counted(count('alfa'), 'alfasundrun', 'alfasundranir')} og ${counted(count('beta'), 'betasundrun', 'betasundranir')}.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ['alfa', 'Alfasundrun'],
              ['beta', 'Betasundrun'],
            ] as const
          ).map(([step, text]) => (
            <button
              key={step}
              type="button"
              // Not `disabled`: the press that brings the student there keeps its focus.
              aria-disabled={!canTake(now, step) || arrived(now)}
              onClick={() => take(step)}
              className={BUTTON}
            >
              {text}
            </button>
          ))}
          <button
            type="button"
            aria-disabled={steps.length === 0}
            onClick={() => setSteps(steps.slice(0, -1))}
            className={`col-span-2 ${BUTTON}`}
          >
            Taka skref til baka
          </button>
        </div>
        <p className="text-sm text-warm-800" role="status">
          <strong>{name[0].toUpperCase() + name.slice(1)}:</strong>{' '}
          <Unbroken
            text={`{${counted(now.z, 'róteind', 'róteindir')}}. Alfasundranir: {${count('alfa')}}. Betasundranir: {${count('beta')}}.`}
          />
          {now.a === GOAL.a && !arrived(now) && <> {protonsOff(now)}</>}
        </p>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={LEID.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
