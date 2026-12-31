import { useRef, type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import {
  focusTarget,
  revealTop,
  useArmedAfter,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '../../utils';
import { ActionButton, InfoBox, OptionList, ResultScreen, SectionBar } from '../Practice';
import { Words } from '../Sections/Words';
import { PAPER_TITLE, type PaperSlot, versionsOf } from './task';
import { markSeen, nextVersions } from './versions';

export interface PaperSectionProps {
  tasks: readonly PaperSlot[];
  onBack: () => void;
  /** What stands with a task, by its id: a table of measurements, a drawing to read. */
  given?: Readonly<Record<string, ReactNode>>;
  /** What the model answer draws, by the task's id. It opens with the answer. */
  figures?: Readonly<Record<string, ReactNode>>;
}

const CHECKLIST = 'Hvað er á blaðinu þínu?';

/**
 * Leystu á blaði: the student solves a task on paper, opens the model answer and ticks what the
 * paper shows. No verdict and no count, so it ends `Lokið`, with a list of what was not ticked.
 * A place with several versions shows the next one once the answer to this one has been seen.
 */
export function PaperSection({
  tasks: slots,
  onBack,
  given = {},
  figures = {},
}: PaperSectionProps) {
  const [index, setIndex] = useKept('PaperSection.index', 0);
  const [shown, setShown] = useKept('PaperSection.shown', false);
  const [ticked, setTicked] = useKept<readonly string[]>('PaperSection.ticked', []);

  const [versions, setVersions] = useKept<readonly number[]>('PaperSection.versions', () =>
    nextVersions(slots)
  );
  const tasks = slots.map((slot, i) => {
    const pool = versionsOf(slot);
    return pool[(versions[i] ?? 0) % pool.length];
  });
  const hasVersions = slots.some((slot) => versionsOf(slot).length > 1);

  const done = index >= tasks.length;
  const item = tasks[Math.min(index, tasks.length - 1)];
  const isLast = index === tasks.length - 1;
  const keyOf = (task: string, check: string) => `${task}.${check}`;
  // A tick is answered beside the list too, not by its own mark alone.
  const tickedHere = item.checks.filter(({ id }) => ticked.includes(keyOf(item.id, id))).length;

  const armed = useArmedAfter(400, `${index}-${shown}`);
  const itemRef = useItemTop<HTMLDivElement>(done ? 'done' : index, { anyWidth: true });
  const solutionRef = useRef<HTMLElement>(null);
  useScreenTop(done, { anyWidth: true });
  useRevealAfterCommit(shown && !done, () => {
    // The answer is read from its top, so a phone puts its heading under the bar at once.
    revealTop(solutionRef.current, { always: true });
    return { bottom: null, tops: [], focus: solutionRef.current };
  });

  const showSolution = () => {
    setShown(true);
    markSeen(slots, index, versions[index] ?? 0);
  };

  const next = () => {
    setIndex(index + 1);
    setShown(false);
  };

  if (done) {
    const missing = tasks
      .map((task) => ({
        ...task,
        checks: task.checks.filter(({ id }) => !ticked.includes(keyOf(task.id, id))),
      }))
      .filter(({ checks }) => checks.length > 0);
    return (
      <>
        <ResultScreen
          title={PAPER_TITLE}
          onMenu={onBack}
          onAgain={() => {
            setTicked([]);
            setVersions(nextVersions(slots));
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
          {hasVersions && (
            <p className="mt-3">
              Ef þú æfir aftur eru önnur efni og aðrar tölur í sumum verkefnunum.
            </p>
          )}
        </ResultScreen>
      </>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-5xl">
        <SectionBar
          title={PAPER_TITLE}
          onBack={onBack}
          position={{ current: index + 1, total: tasks.length }}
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
              {given[item.id]}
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
                {figures[item.id]}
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
                  Merktu við það sem stendur þar. Listinn er fyrir þig og telst ekki með.{' '}
                  <span className="whitespace-nowrap" data-paper-ticks>
                    Merkt við {tickedHere} af {item.checks.length}.
                  </span>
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
                <ActionButton key="show" onClick={armed(showSolution)}>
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
    </>
  );
}
