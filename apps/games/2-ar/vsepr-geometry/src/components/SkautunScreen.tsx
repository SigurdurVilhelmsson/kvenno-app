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
import { useKept } from '@shared/hooks';
import {
  revealSpan,
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  ARROW_RULE,
  BOND_MOMENT,
  CO2,
  H2O,
  LONG_BOND,
  NONPOLAR,
  QUESTION,
  RULE,
  RULE_HEADING,
  SHAPE_NAME,
  SHORT_BOND,
  SKAUTUN_ITEMS,
  SKAUTUN_TITLE,
  answerOf,
  bondKinds,
  difference,
  drawingLabel,
  electronegativityLine,
  explanation,
  firstMiss,
  optionLabel,
  optionsOf,
  sumLabel,
} from '../data/skautun';
import { ArrowLegend, MoleculeDrawing, MomentSum, SummedMolecule, scaleOf } from './DipoleViews';

interface Props {
  /** Called once, when the result opens. A right second try counts. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/** The rule and how an arrow is drawn: what a student weighs with. */
function Rule() {
  return (
    <div className="space-y-1.5 text-sm text-warm-700">
      <p>{ARROW_RULE}</p>
      <p>{RULE}</p>
    </div>
  );
}

/**
 * The page the practice opens on (teach before test): what a bond moment is, with the book's
 * short and long arrow, and how they add, with the book's own pair. Every arrow and both
 * verdicts are worked out from the electronegativities.
 */
function SkautunExample({ onDone }: { onDone: () => void }) {
  const shared = scaleOf(SHORT_BOND, LONG_BOND);
  const [short] = bondKinds(SHORT_BOND);
  const [long] = bondKinds(LONG_BOND);
  return (
    <div className="space-y-5 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:space-y-3 phone:p-3">
      <div>
        <h2 className="text-xl font-bold text-warm-800 sm:text-2xl phone:text-lg">
          Sýnidæmi: koldíoxíð og vatn
        </h2>
        <p className="mt-1 text-sm text-warm-600">
          Hvorug sameindin kemur fyrir í spurningunum á eftir.
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="font-bold text-warm-800">1. Tvískautsvægi efnatengis</h3>
        <p className="text-sm text-warm-700">
          {BOND_MOMENT} {ARROW_RULE}
        </p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          {[
            { bond: SHORT_BOND, moment: short },
            { bond: LONG_BOND, moment: long },
          ].map(({ bond, moment }) => (
            <figure key={bond.id} className="flex items-center gap-3">
              <MoleculeDrawing
                molecule={bond}
                label={drawingLabel(bond, true)}
                arrows
                scale={shared}
              />
              <figcaption className="text-sm text-warm-700">
                munur {difference(moment.size)}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-warm-800">2. Tvískautsvægi sameindar</h3>
        <p className="text-sm text-warm-700">
          Tvískautsvægi sameindar er summa tvískautsvægja tengjanna. Örvar eru lagðar saman með því
          að raða þeim hverri á eftir annarri: endi þær þar sem þær byrjuðu er summan núll.
        </p>
        <div className="grid gap-2">
          <SummedMolecule molecule={CO2} framed />
          <SummedMolecule molecule={H2O} framed />
        </div>
        <ArrowLegend sum />
      </section>

      <section className="space-y-2">
        <h3 className="font-bold text-warm-800">3. {RULE_HEADING}</h3>
        <p className="text-sm text-warm-700">{RULE}</p>
      </section>

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onDone}>Byrja</ActionButton>
      </div>
    </div>
  );
}

/**
 * Skautuð eða óskautuð?: eight molecules the book rules on. For each the student sees the
 * shape and the atoms' electronegativities and says whether the bond moments cancel, and if not
 * which end is the negative one. The arrows and their sum are the answer, so they are drawn
 * only with the last verdict; a wrong first try is told what its answer claims and how to test
 * it (`docs/game-ux-standard.md`).
 */
export function SkautunScreen({ onComplete, onBack }: Props) {
  const [page, setPage] = useKept<'example' | 'practice'>('SkautunScreen.page', 'example');
  const run = usePracticeRun(SKAUTUN_ITEMS.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useKept<string | null>('SkautunScreen.selected', null);
  const [retrying, setRetrying] = useKept('SkautunScreen.retrying', false);
  const [round, setRound] = useKept('SkautunScreen.round', 0);
  const wide = useIsWide();
  const phone = useIsPhone();

  const item = SKAUTUN_ITEMS[Math.min(index, SKAUTUN_ITEMS.length - 1)];
  const answer = answerOf(item);
  // The verdict on screen is the last one for this question: the arrows may now be drawn.
  const settled = answered && (run.isRight || run.showAnswer);

  useScreenTop(page === 'practice' ? (done ? 'done' : `play-${round}`) : page, { anyWidth: true });
  // A phone jumps to the new question, so the reveal below measures the page where it rests.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
  const viewRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and focus
  // on the verdict, never on Næsta, so a second Enter lands on nothing. With the last verdict a
  // phone has put the question away (below), so the span starts at the molecule and its arrows.
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops:
        settled && phone
          ? [cardRef.current, viewRef.current, feedbackRef.current]
          : [promptRef.current, feedbackRef.current],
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
      tops: [cardRef.current, viewRef.current, promptRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // Every question on a phone: the page moves just far enough to show Athuga with the card above
  // it, and on a short phone, where the card is taller than the screen, with the molecule above
  // it. A laptop stays at the top.
  useEffect(() => {
    if (page === 'practice' && !done) {
      revealSpan(checkRef.current, [cardRef.current, viewRef.current]);
    }
  }, [page, round, done, index, cardRef]);

  // The result is recorded when its screen opens.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    if (answered || selected === null) return;
    run.check(selected === answer);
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

  /** The reason under the verdict. A first wrong try hears only of the answer it chose. */
  const reason = (): string => {
    if (run.isRight) return explanation(item);
    if (!settled) return selected === null ? '' : firstMiss(item, selected);
    return `Rétt svar: ${optionLabel(item, answer)}\n${explanation(item)}`;
  };

  if (page === 'example') {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionBar title={SKAUTUN_TITLE} onBack={onBack} />
        <SkautunExample onDone={() => setPage('practice')} />
      </div>
    );
  }

  if (done) {
    return (
      <ResultScreen
        title={SKAUTUN_TITLE}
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

  const drawing = (
    <MoleculeDrawing
      molecule={item}
      label={drawingLabel(item, settled)}
      arrows={settled}
      className="shrink-0"
    />
  );
  // The values to compare: one line on a phone, to leave the height to the drawing.
  const values = (
    <dl className="text-sm text-warm-700 phone:flex phone:flex-wrap phone:justify-center phone:gap-x-2">
      <dt className="font-semibold text-warm-800">Rafneikvæðni</dt>
      <dd className="font-mono">{electronegativityLine(item)}</dd>
    </dl>
  );
  const legend = <ArrowLegend sum={answer !== NONPOLAR && item.outer.length > 1} />;

  // The molecule in its shape with the values to compare. With the last verdict the bond moments
  // are drawn on the bonds and added beside them. A phone then lays the sum next to the molecule
  // and puts the question and the options not chosen away, so that the arrows, the verdict and
  // Næsta share the screen.
  const view =
    phone && settled ? (
      <div ref={viewRef} className="space-y-1.5" data-skautun-view>
        <div
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1"
          data-skautun-sum
        >
          {drawing}
          <MomentSum molecule={item} label={sumLabel(item)} />
        </div>
        {values}
        <div className="flex justify-center">{legend}</div>
      </div>
    ) : (
      <div
        ref={viewRef}
        className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
        data-skautun-view
      >
        {drawing}
        <div className="min-w-0 space-y-2">
          {values}
          {settled && (
            <div className="space-y-1.5" data-skautun-sum>
              <MomentSum molecule={item} label={sumLabel(item)} />
              {legend}
            </div>
          )}
        </div>
      </div>
    );

  const question = (
    <>
      <p
        ref={promptRef}
        className={`mb-3 font-semibold text-warm-800 phone:mb-2 ${settled ? 'phone:sr-only' : ''}`}
      >
        {QUESTION}
      </p>
      <OptionList
        options={optionsOf(item)}
        label={QUESTION}
        selected={selected}
        onSelect={setSelected}
        disabled={answered}
        groupRef={optionsRef}
        className="mb-4 phone:mb-3"
        optionClassName={settled ? 'phone:aria-[checked=false]:hidden' : ''}
      />
      {actions}
    </>
  );

  // The rule: closed on a phone until opened, always open elsewhere.
  const reference = (
    <PhoneDisclosure
      summary={RULE_HEADING}
      className={`rounded-xl bg-white p-4 shadow-sm phone:p-2 ${wide ? 'mt-4' : 'mt-6 phone:mt-3'}`}
      buttonClassName="text-warm-700 border-transparent"
    >
      <h3 className="mb-2 font-bold text-warm-700 phone:sr-only">{RULE_HEADING}</h3>
      <Rule />
    </PhoneDisclosure>
  );

  const heading = (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 phone:mb-2">
      <h2 data-item-start className="text-xl font-bold text-warm-800 phone:text-lg">
        {item.name}
      </h2>
      <span
        className="rounded-lg bg-warm-50 px-3 py-1 font-mono text-xl font-bold text-warm-800 phone:text-lg"
        role="img"
        aria-label={`Efni: ${item.formula}`}
      >
        {item.formula}
      </span>
      <span className="rounded-full bg-warm-100 px-3 py-1 text-sm text-warm-700">
        {SHAPE_NAME[item.shape]}
      </span>
    </div>
  );

  return (
    <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
      <SectionBar title={SKAUTUN_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

      {/* A laptop: the molecule | the question, the action row and the verdict, so the verdict
          is on screen with the arrows it speaks of. */}
      <div className={wide ? 'grid grid-cols-[2fr_3fr] items-start gap-6' : ''}>
        <div ref={cardRef} className="rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:p-3">
          {heading}
          <div className={wide ? '' : 'mb-4 phone:mb-3'}>{view}</div>
          {!wide && question}
        </div>

        {wide && (
          <div>
            <div className="rounded-2xl bg-white p-4 shadow-lg">{question}</div>
            {reference}
          </div>
        )}
      </div>

      {!wide && reference}
    </div>
  );
}
