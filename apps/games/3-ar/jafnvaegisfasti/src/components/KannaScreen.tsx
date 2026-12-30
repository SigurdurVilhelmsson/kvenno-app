import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { equationOf, kcExpression } from '@shared/engine/equilibrium';
import { useKept } from '@shared/hooks';
import { useItemTop } from '@shared/utils';

import { LAST_WORDS, OPENING_WORDS, SEARCH_WORDS } from '../data/kanna';
import {
  COMBINATIONS,
  IODIDE_COMBINATIONS,
  NITROGEN,
  isConstant,
  spreadOf,
  valuesOf,
  type CombinationId,
} from '../engine/kanna';
import { KannaMixtures } from './KannaMixtures';
import { FlaskTable, IodideFlasks, IodideValues, OpeningFlasks } from './KannaViews';

/**
 * Kanna — find the constant before it has a name.
 *
 * Part 1 starts from the law: products over reactants, each to the power of its coefficient.
 * Here the student finds it. Two flasks filled from opposite ends finish alike (predicted
 * first), five flasks filled differently do not, and the student tries one way of putting the
 * concentrations together after another until one gives the same number in all five. That number
 * is then named K. A second reaction asks what the find says when there are two reactants, and
 * the last page lets Q run to K from four mixtures (`KannaMixtures`).
 *
 * A run of pages to try things on (`docs/game-ux-standard.md`). Nothing is right or wrong and
 * nothing is counted, so it ends `Lokið` on the menu.
 */

const PAGES = 4;

function SearchPage({ onNext }: { onNext: () => void }) {
  const [tried, setTried] = useKept<CombinationId | null>('SearchPage.tried', null);
  // Once the constant has been met the way on stays, whatever is looked at after it.
  const [found, setFound] = useKept('SearchPage.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const choose = (id: CombinationId) => {
    setTried(id);
    if (isConstant(valuesOf(id))) setFound(true);
  };

  let line = SEARCH_WORDS.goal;
  if (tried) {
    const values = valuesOf(tried);
    line = isConstant(values) ? SEARCH_WORDS.found : SEARCH_WORDS.mixed(spreadOf(values));
  }

  return (
    <ExplorePage
      heading={SEARCH_WORDS.heading}
      body={SEARCH_WORDS.body}
      view={
        <div ref={viewRef}>
          <p className="mb-2 text-center font-mono text-lg text-warm-800 phone:mb-1.5 phone:text-base">
            {equationOf(NITROGEN)}
          </p>
          <div
            role="group"
            aria-label={SEARCH_WORDS.controls}
            className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3 phone:gap-1.5 phone-land:grid-cols-2"
          >
            {COMBINATIONS.map((combination) => (
              <button
                key={combination.id}
                type="button"
                aria-pressed={tried === combination.id}
                onClick={() => choose(combination.id)}
                className={`min-h-11 whitespace-nowrap rounded-lg border-2 px-2 font-mono text-sm font-semibold transition-colors phone:text-xs ${
                  tried === combination.id
                    ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                    : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                }`}
              >
                {combination.label}
              </button>
            ))}
          </div>
          <FlaskTable tried={tried} />
        </div>
      }
    >
      {found ? (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onNext}>
          <p role="status" className="font-semibold">
            <Unbroken text={line} />
          </p>
          <p className="mt-1">
            <Unbroken text={SEARCH_WORDS.named} />
          </p>
          <p className="mt-1 font-mono">{kcExpression(NITROGEN)}</p>
        </ExploreOnward>
      ) : (
        <p role="status" className="mt-3 text-sm font-semibold text-warm-800 phone:mt-2">
          <Unbroken text={line} />
        </p>
      )}
    </ExplorePage>
  );
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function KannaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('KannaScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => setIndex((n) => n + 1);

  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar title="Kanna" onBack={onBack} position={{ current: index + 1, total: PAGES }} />
      <div ref={pageRef}>
        {index === 0 && (
          <PredictionStep
            key="opening"
            setup={(revealed) => (
              <>
                <p className="mb-2 text-sm text-warm-700">
                  <Unbroken text={OPENING_WORDS.setup} />
                </p>
                <OpeningFlasks revealed={revealed} />
              </>
            )}
            question={OPENING_WORDS.question}
            options={OPENING_WORDS.options}
            outcome={OPENING_WORDS.outcome}
            explanation={<Unbroken text={OPENING_WORDS.explanation} />}
            onDone={next}
          >
            {null}
          </PredictionStep>
        )}
        {index === 1 && <SearchPage onNext={next} />}
        {index === 2 && (
          <PredictionStep
            key="last"
            setup={
              <>
                <p className="text-sm text-warm-700">
                  <Unbroken text={LAST_WORDS.setup} />
                </p>
                <IodideFlasks />
              </>
            }
            question={LAST_WORDS.question}
            options={IODIDE_COMBINATIONS.map(({ id, label }) => ({
              id,
              label: <span className="whitespace-nowrap font-mono">{label}</span>,
            }))}
            outcome={LAST_WORDS.outcome}
            explanation={<Unbroken text={LAST_WORDS.explanation} />}
            onDone={next}
          >
            <IodideValues />
          </PredictionStep>
        )}
        {index === 3 && <KannaMixtures onDone={onComplete} />}
      </div>
    </div>
  );
}
