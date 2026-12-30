import { useLayoutEffect, useRef } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, useItemTop } from '@shared/utils';

import {
  ATOMSMIDJA_TITLE,
  CARBON_12,
  FINDS,
  MODEL_NOTE,
  PREDICTIONS,
  WORKSHOP,
} from '../data/atomsmidja';
import { atomSymbol, changed, type Atom, type Particle } from '../utils/atom';
import { AtomPanel, ParticleKey, ParticleRows } from './AtomViews';

/**
 * Atómsmiðjan: what a proton, a neutron and an electron each do to an atom.
 *
 * Three predictions on one carbon atom, a particle of one kind added each time, and then a
 * workshop where the student adds and takes away freely and looks for four kinds of atom. The
 * readouts stand beside the drawing throughout. Nothing is right or wrong and nothing is
 * counted, so it ends `Lokið` on the menu; the practice after it hides the readouts.
 */

const PAGES = PREDICTIONS.length + 1;

/** Under the first drawing; on a phone, whose first page is full, under the workshop's list. */
const Note = ({ phone = false }: { phone?: boolean }) => (
  <p className={`mt-1 text-xs text-warm-600 ${phone ? 'hidden phone:block' : 'phone:hidden'}`}>
    {MODEL_NOTE}
  </p>
);

function Workshop({ onDone }: { onDone: () => void }) {
  const [atom, setAtom] = useKept<Atom>('Workshop.atom', CARBON_12);
  /** The atom that first met each find, by the find's id. */
  const [met, setMet] = useKept<Record<string, Atom>>('Workshop.met', {});
  // The line is about the atom on screen, whether or not it is the first of its kind.
  const line =
    FINDS.filter((find) => find.met(atom))
      .map((find) => find.said(atom))
      .join(' ') || WORKSHOP.start;
  const done = FINDS.every(({ id }) => met[id]);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  const change = (particle: Particle, by: 1 | -1) => {
    const next = changed(atom, particle, by);
    setAtom(next);
    const finds = FINDS.filter((find) => find.met(next));
    setMet({ ...Object.fromEntries(finds.map(({ id }) => [id, next])), ...met });
  };

  return (
    <ExplorePage
      heading={WORKSHOP.heading}
      body={WORKSHOP.body}
      view={
        <div ref={viewRef}>
          <AtomPanel atom={atom} />
          <div className="mt-2">
            <ParticleRows atom={atom} onChange={change} />
          </div>
        </div>
      }
    >
      {/* Three lines are kept free on a phone, so a find does not push the list down. */}
      <p role="status" className="mt-2 min-h-15 text-sm text-warm-800" data-find-line>
        <Unbroken text={line} />
      </p>
      <h3 className="text-sm font-semibold text-warm-800">{WORKSHOP.listHeading}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {FINDS.map(({ id, label }) => (
          // A met line is a new node: under reduced motion the bold of a reused one, and the line
          // it wraps onto, would come a frame after the page has scrolled.
          <li
            key={met[id] ? `${id}-met` : id}
            className={met[id] ? 'font-semibold text-green-800' : 'text-warm-700'}
            data-find={id}
            data-met={met[id] ? true : undefined}
          >
            <span aria-hidden="true">{met[id] ? '✓' : '○'}</span> {label}
            {met[id] && (
              <span className="whitespace-nowrap font-normal"> ({atomSymbol(met[id])})</span>
            )}
          </li>
        ))}
      </ul>
      <Note phone />
      {done && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <p className="font-semibold">{WORKSHOP.found[0]}</p>
          <p className="mt-1">{WORKSHOP.found[1]}</p>
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

export function AtomsmidjaScreen({ onComplete, onBack }: Props) {
  const [index, setIndex] = useKept('AtomsmidjaScreen.index', 0);
  const pageRef = useItemTop<HTMLDivElement>(index, { gap: 0 });
  const next = () => setIndex((n) => n + 1);
  // The card that opened the section has gone with the menu, so the section's name takes focus.
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    focusTarget(mainRef.current?.querySelector('h1') ?? null);
  }, []);
  const prediction = PREDICTIONS[index];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      <main ref={mainRef} className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6 phone:py-2">
        <SectionBar
          title={ATOMSMIDJA_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: PAGES }}
        />
        <div ref={pageRef}>
          {prediction ? (
            <PredictionStep
              key={prediction.id}
              setup={(revealed) => (
                <>
                  <p className="mb-2 text-sm text-warm-700">
                    <Unbroken text={prediction.setup} />
                  </p>
                  <AtomPanel
                    atom={revealed ? prediction.after : CARBON_12}
                    from={revealed ? CARBON_12 : undefined}
                    note={
                      <>
                        <ParticleKey />
                        {index === 0 && <Note />}
                      </>
                    }
                  />
                </>
              )}
              question={prediction.question}
              options={prediction.options.map(({ id, label }) => ({
                id,
                label: <Unbroken text={label} />,
              }))}
              outcome={prediction.outcome}
              explanation={prediction.explanation.map((sentence, place) => (
                <p key={sentence} className={place > 0 ? 'mt-1' : ''}>
                  <Unbroken text={sentence} />
                </p>
              ))}
              onDone={next}
            >
              {null}
            </PredictionStep>
          ) : (
            <Workshop onDone={onComplete} />
          )}
        </div>
      </main>
    </div>
  );
}
