import { useRef } from 'react';

import { ActionButton, InfoBox, OptionList, ResultScreen, SectionBar } from '@shared/components';
import { Orkurit } from '@shared/components/Orkurit';
import { Words } from '@shared/components/Sections';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealTop,
  useArmedAfter,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { BLAD_TITLE, PAPER_TASKS, PROFILE, RUNS, conc, rateText } from '../data/bladaverkefni';

function RunsTable() {
  return (
    <table className="w-full max-w-md border-collapse text-center" data-paper-table>
      <thead>
        <tr className="bg-warm-100 text-sm text-warm-800">
          {['Tilraun', '[A] (M)', '[B] (M)', 'Hraði (M/s)'].map((name) => (
            <th key={name} scope="col" className="border border-warm-300 px-2 py-1.5">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {RUNS.map(({ a, b, rate }, i) => (
          <tr key={i}>
            {[i + 1, conc(a), conc(b), rateText(rate)].map((cell, column) => (
              <td key={column} className="border border-warm-300 px-2 py-1.5">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const CHECKLIST = 'Hvað er á blaðinu þínu?';

/**
 * Leystu á blaði: the student solves a task on paper, opens the model answer and ticks what the
 * paper shows. No verdict and no count, so it ends `Lokið`, with a list of what was not ticked.
 */
export function BladScreen({ onBack }: { onBack: () => void }) {
  const [index, setIndex] = useKept('BladScreen.index', 0);
  const [shown, setShown] = useKept('BladScreen.shown', false);
  const [ticked, setTicked] = useKept<readonly string[]>('BladScreen.ticked', []);

  const done = index >= PAPER_TASKS.length;
  const item = PAPER_TASKS[Math.min(index, PAPER_TASKS.length - 1)];
  const isLast = index === PAPER_TASKS.length - 1;
  const keyOf = (task: string, check: string) => `${task}.${check}`;

  const armed = useArmedAfter(400, `${index}-${shown}`);
  const itemRef = useItemTop<HTMLDivElement>(done ? 'done' : index, { anyWidth: true });
  const solutionRef = useRef<HTMLElement>(null);
  useScreenTop(done, { anyWidth: true });
  useRevealAfterCommit(shown && !done, () => {
    // The answer is read from its top, so a phone puts its heading under the bar at once.
    revealTop(solutionRef.current, { always: true });
    return { bottom: null, tops: [], focus: solutionRef.current };
  });

  const next = () => {
    setIndex(index + 1);
    setShown(false);
  };

  if (done) {
    const missing = PAPER_TASKS.map((task) => ({
      ...task,
      checks: task.checks.filter(({ id }) => !ticked.includes(keyOf(task.id, id))),
    })).filter(({ checks }) => checks.length > 0);
    return (
      <Frame>
        <ResultScreen
          title={BLAD_TITLE}
          onMenu={onBack}
          onAgain={() => {
            setTicked([]);
            setShown(false);
            setIndex(0);
            focusTarget(document.querySelector('h1'));
          }}
        >
          {missing.length === 0 ? (
            <p>Allt á gátlistunum er á blaðinu þínu.</p>
          ) : (
            <div className="space-y-3 text-left" data-paper-missing>
              <p>Þú merktir ekki við þessi atriði. Farðu yfir þau áður en þú reynir aftur.</p>
              {missing.map(({ id, heading, checks }) => (
                <div key={id}>
                  <h2 className="font-bold text-warm-800">{heading}</h2>
                  <ul className="list-disc space-y-1 pl-5">
                    {checks.map((check) => (
                      <li key={check.id}>{check.text}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </ResultScreen>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="mx-auto max-w-5xl">
        <SectionBar
          title={BLAD_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: PAPER_TASKS.length }}
        />
        <div
          ref={itemRef}
          className="grid grid-cols-1 items-start gap-4 rounded-xl bg-white p-4 text-warm-800 shadow-md sm:p-6 lg:grid-cols-2 lg:gap-6 phone:gap-3 phone:p-3"
        >
          <div className="min-w-0 space-y-4 phone:space-y-3">
            <div className="space-y-3" data-item-start>
              <h2 className="text-xl font-bold phone:text-lg">{item.heading}</h2>
              {item.task.map((line) => (
                <p key={line}>
                  <Words text={line} />
                </p>
              ))}
              {item.id === 'hradalogmal' && <RunsTable />}
              {item.parts && (
                <ol className="list-[lower-alpha] space-y-1 pl-6">
                  {item.parts.map((part) => (
                    <li key={part}>
                      <Words text={part} />
                    </li>
                  ))}
                </ol>
              )}
            </div>
            {shown && (
              <section
                ref={solutionRef}
                tabIndex={-1}
                aria-label="Lausn"
                className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900 outline-none"
                data-paper-solution
              >
                <h3 className="font-bold">Lausn</h3>
                {item.id === 'orkurit' && <Orkurit profile={PROFILE} explained />}
                {item.solution.map((line) => (
                  <p key={line}>
                    <Words text={line} />
                  </p>
                ))}
              </section>
            )}
          </div>
          <div className="min-w-0 space-y-4 phone:space-y-3">
            {shown ? (
              <div className="space-y-2">
                <h3 className="font-bold">{CHECKLIST}</h3>
                <p className="text-sm text-warm-700">
                  Merktu við það sem stendur þar. Listinn er fyrir þig og telst ekki með.
                </p>
                <OptionList
                  multiple
                  label={CHECKLIST}
                  className="space-y-2"
                  options={item.checks.map(({ id, text }) => ({ id, label: text }))}
                  selected={
                    new Set(
                      item.checks
                        .filter(({ id }) => ticked.includes(keyOf(item.id, id)))
                        .map(({ id }) => id)
                    )
                  }
                  onSelect={(id) => {
                    const key = keyOf(item.id, id);
                    setTicked(
                      ticked.includes(key)
                        ? ticked.filter((other) => other !== key)
                        : [...ticked, key]
                    );
                  }}
                />
              </div>
            ) : (
              <InfoBox>
                Leystu verkefnið á blaði, eins og á prófi. Skrifaðu niður öll skref og allar
                einingar. Opnaðu lausnina þegar þú hefur lokið við það.
              </InfoBox>
            )}
            <div className="flex">
              {!shown ? (
                <ActionButton key="show" onClick={armed(() => setShown(true))}>
                  Sjá lausnina
                </ActionButton>
              ) : isLast ? (
                <ActionButton key="end" onClick={armed(next)}>
                  Sjá niðurstöður
                </ActionButton>
              ) : (
                <ActionButton key="next" onClick={armed(next)}>
                  Næsta
                </ActionButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 phone:p-2">
    {children}
  </div>
);
