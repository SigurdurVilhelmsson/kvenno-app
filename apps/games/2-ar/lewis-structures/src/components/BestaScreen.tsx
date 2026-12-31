import { useEffect, useRef } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  revealSpan,
  shuffleArray,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  BESTA_EXAMPLE,
  BESTA_ITEMS,
  BESTA_TITLE,
  GUIDELINES,
  answerOf,
  candidateLabel,
  chargeList,
  comparison,
  firstMiss,
  type BestaItem,
  type Candidate,
} from '../data/besta';
import { withCharges } from '../utils/formalCharge';
import { LewisStructure } from './LewisStructure';

interface Props {
  /** Called once, when the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * One candidate as the student reads it: the drawing, and its formula written on a line so a
 * verdict can name it. Its formal charges and the mark on the preferred one come with the last
 * verdict, since they are the answer; the mark is teal, green and red being the verdict panel's.
 */
function CandidateRow({
  candidate,
  settled,
  preferred,
}: {
  candidate: Candidate;
  settled: boolean;
  preferred: boolean;
}) {
  return (
    <span className="flex items-center gap-3 phone:gap-2">
      <span className="block w-[190px] shrink-0 phone:w-[168px]">
        <LewisStructure
          drawing={settled ? withCharges(candidate.drawing) : candidate.drawing}
          label={candidateLabel(candidate)}
          showFormalCharges={settled}
          maxWidth={190}
        />
      </span>
      <span className="min-w-0">
        <span className="block font-mono font-bold text-warm-800" aria-hidden="true">
          {candidate.formula}
        </span>
        {settled && (
          <span className="mt-0.5 block text-xs font-normal text-warm-600">
            {chargeList(candidate)}
          </span>
        )}
        {settled && preferred && (
          <span className="mt-1 inline-block rounded-full bg-teal-700 px-2 py-0.5 text-xs text-white">
            Æskilegust
          </span>
        )}
      </span>
    </span>
  );
}

/** The four guidelines, numbered as in the book: the reference a student weighs with. */
function Guidelines() {
  return (
    <ol className="space-y-1.5 text-sm text-warm-700">
      {GUIDELINES.map((g) => (
        <li key={g.number} className="flex gap-2">
          <span className="font-bold text-warm-800">{g.number}.</span>
          <span>{g.text}</span>
        </li>
      ))}
    </ol>
  );
}

const GUIDELINES_HEADING = 'Leiðbeiningar um formlega hleðslu';

/**
 * The page the practice opens on (teach before test): the book's four guidelines, and its own
 * example of them, three formulas for koldíoxíð. Every charge and the verdict on each formula
 * are worked out from the drawings.
 */
function BestaExample({ onDone }: { onDone: () => void }) {
  const { best } = answerOf(BESTA_EXAMPLE);
  return (
    <div className="space-y-5 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
      <div>
        <h2 className="text-xl font-bold text-warm-800 sm:text-2xl phone:text-lg">
          Sýnidæmi: þrjár myndir fyrir koldíoxíð
        </h2>
        <p className="mt-1 text-sm text-warm-600">
          Koldíoxíð kemur ekki fyrir í spurningunum á eftir.
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="font-bold text-warm-800">1. {GUIDELINES_HEADING}</h3>
        <p className="text-sm text-warm-700">
          Oft má teikna fleiri en eina Lewis-mynd þar sem hvert atóm hefur áttuhvolf. Formlegar
          hleðslur segja þá hver þeirra er æskilegust:
        </p>
        <Guidelines />
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-warm-800">2. Koldíoxíð, CO₂</h3>
        <p className="text-sm text-warm-700">
          Hér eru þrjár myndir með þessum þremur atómum og í þeim öllum hefur hvert atóm áttuhvolf:
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {BESTA_EXAMPLE.candidates.map((c) => (
            <figure
              key={c.id}
              className={`space-y-1 rounded-xl border-2 p-2 ${
                c === best ? 'border-teal-600 bg-teal-50' : 'border-warm-200 bg-white'
              }`}
            >
              <LewisStructure
                drawing={withCharges(c.drawing)}
                label={`${candidateLabel(c)} Formlegar hleðslur: ${chargeList(c)}.`}
                maxWidth={190}
                className="mx-auto"
              />
              <figcaption className="text-center">
                <span className="block font-mono text-sm font-bold text-warm-800">{c.formula}</span>
                <span className="block text-xs text-warm-600">{chargeList(c)}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="text-sm text-warm-700">
          {comparison(BESTA_EXAMPLE)} <strong>{best.formula}</strong> er því æskilegust.
        </p>
      </section>

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onDone}>Byrja</ActionButton>
      </div>
    </div>
  );
}

/**
 * Besta myndin: for each species three drawn Lewis formulas, every atom with its octet, and
 * the student says which is preferred. Nothing but formal charge tells them apart, so the
 * choice cannot be made without counting it. A wrong first try is told the charges of the
 * formula it chose and how that falls short, never which one is right
 * (`docs/game-ux-standard.md`).
 */
export function BestaScreen({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'example' | 'practice'>('BestaScreen.page', 'example');
  const run = usePracticeRun(BESTA_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<string | null>('BestaScreen.selected', null);
  const [retrying, setRetrying] = useKept('BestaScreen.retrying', false);
  const [round, setRound] = useKept('BestaScreen.round', 0);
  const wide = useIsWide();

  const item: BestaItem = BESTA_ITEMS[Math.min(index, BESTA_ITEMS.length - 1)];
  const { best } = answerOf(item);
  // The data lists the preferred formula first. Shuffled once per question, so the list holds
  // still while the student answers.
  const candidates = useKeptMemo(
    'BestaScreen.candidates',
    () => shuffleArray(BESTA_ITEMS[Math.min(index, BESTA_ITEMS.length - 1)].candidates),

    [index, round]
  );
  const picked = candidates.find((c) => c.id === selected);
  // The verdict on screen is the last one for this question: the charges may now be drawn.
  const settled = answered && (run.isRight || run.showAnswer);
  const question = 'Hvaða mynd er æskilegust?';

  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0 });
  const promptRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and focus
  // on the verdict, never on Næsta, so a second Enter lands on nothing.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [promptRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away and clears the wrong choice: focus returns to the
  // options.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [cardRef.current, promptRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // The first question on a phone: the page moves just far enough to show Athuga with the card
  // above it. Later questions get the same from `useItemTop`. A laptop stays at the top.
  useEffect(() => {
    if (page === 'practice' && !done) revealSpan(checkRef.current, [cardRef.current]);
  }, [page, round, done, cardRef]);

  // The result is recorded when its screen opens.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked === best);
  };
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    run.retry();
  };
  const clearItem = () => {
    setSelected(null);
    setRetrying(false);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /** The reason under the verdict. A first wrong try hears only of the formula it chose. */
  const reason = (): string => {
    if (run.isRight) return comparison(item);
    if (!settled) return picked ? firstMiss(item, picked) : '';
    return `Rétt svar: ${best.formula}\n${comparison(item)}`;
  };

  if (page === 'example') {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={BESTA_TITLE} onBack={onBack} />
        <BestaExample onDone={() => setPage('practice')} />
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={BESTA_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={handleAgain}
      />
    );
  }

  const verdict = answered && (
    <div
      ref={feedbackRef}
      tabIndex={-1}
      role="group"
      aria-label="Niðurstaða"
      className="mb-4 focus:outline-none phone:mb-3"
    >
      <FeedbackPanel
        feedback={{ isCorrect: run.isRight, explanation: reason() }}
        config={{
          showExplanation: true,
          showMisconceptions: false,
          showRelatedConcepts: false,
          showNextSteps: false,
        }}
      />
    </div>
  );

  // Athuga and Næsta are separate elements, never one button relabelled: the row after a check
  // mounts with the verdict, and ignores a press for 400 ms.
  const actions = (
    <>
      {!answered && (
        <PracticeActions
          run={run}
          onCheck={handleCheck}
          onRetry={handleRetry}
          onNext={handleNext}
          canCheck={selected !== null}
          checkRef={checkRef}
        />
      )}
      {verdict}
      {answered && (
        <PracticeActions
          run={run}
          onCheck={handleCheck}
          onRetry={handleRetry}
          onNext={handleNext}
          nextRef={nextRef}
        />
      )}
    </>
  );

  // The guidelines: closed on a phone until opened, always open elsewhere.
  const reference = (
    <PhoneDisclosure
      summary={GUIDELINES_HEADING}
      className={`rounded-xl bg-white p-4 shadow-sm phone:p-2 ${wide ? 'mt-4' : 'mt-6 phone:mt-3'}`}
      buttonClassName="text-warm-700 border-transparent"
    >
      <h3 className="mb-2 font-bold text-warm-700 phone:sr-only">{GUIDELINES_HEADING}</h3>
      <Guidelines />
    </PhoneDisclosure>
  );

  return (
    <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
      <SectionBar title={BESTA_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      {/* A laptop: the three formulas | the action row, the verdict and the guidelines, so the
          row and the verdict are on screen with the formulas. */}
      <div className={wide ? 'grid grid-cols-[3fr_2fr] items-start gap-6' : ''}>
        <div ref={cardRef} className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 data-item-start className="text-xl font-bold text-warm-800 phone:text-lg">
              Lewis-mynd fyrir {item.nameAccusative}
            </h2>
            <span
              className="rounded-lg bg-warm-50 px-3 py-1 font-mono text-xl font-bold text-warm-800 phone:text-lg"
              role="img"
              aria-label={`Efni: ${item.species}`}
            >
              {item.species}
            </span>
          </div>
          <p ref={promptRef} className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
            Hér eru þrjár Lewis-myndir og í þeim öllum hefur hvert atóm áttuhvolf. Reiknaðu formlegu
            hleðslurnar. <strong className="text-warm-800">{question}</strong>
          </p>

          <OptionList
            options={candidates.map((c) => ({
              id: c.id,
              label: <CandidateRow candidate={c} settled={settled} preferred={c === best} />,
            }))}
            label={question}
            selected={selected}
            onSelect={setSelected}
            disabled={answered}
            groupRef={optionsRef}
            className={wide ? '' : 'mb-4 phone:mb-3'}
            // With the last verdict the three formulas are what its reason compares, charges
            // and all: none of them is dimmed then.
            optionClassName={settled ? 'disabled:opacity-100!' : ''}
          />

          {!wide && actions}
        </div>

        {wide && (
          <div>
            <div className="rounded-2xl bg-white p-4 shadow-lg">{actions}</div>
            {reference}
          </div>
        )}
      </div>

      {!wide && reference}
    </div>
  );
}
