import { useEffect, useId, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  useRunRecord,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useArmedAfter,
  useArmedSince,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { PREDICT_CHAIN, PREDICT_NUMBERING, drawChainRun } from '../data/skeletons';
import {
  BRANCH_CHOICES,
  EMPTY_PICK,
  PARENT_CHOICES,
  chainHint,
  describeNumbered,
  explainName,
  isComplete,
  locantChoices,
  nameHint,
  nameParts,
  numberingHint,
  numberingStatus,
  pickedName,
  wrongParts,
  type NamePick,
} from '../utils/nameTray';
import {
  locantText,
  locantsFrom,
  longestChainLength,
  longestChains,
  longestStraightRun,
  nameSkeleton,
  traceChain,
  type Skeleton,
} from '../utils/skeleton';
import { SkeletonView } from './SkeletonView';
import { WholeNames } from './WholeNames';

/**
 * "Lengsta keðjan": find the longest chain of a branched alkane, number it and name it.
 *
 * Part 2 hands the student molecules drawn as one straight row, so the chain never has to
 * be found. Here every drawing's longest chain turns a corner, and nothing is named until
 * the student has traced the chain and chosen the end it is numbered from, the two steps
 * the textbook's rules open with (efnafræði 2e, kafli 20). The screen follows
 * `docs/game-ux-standard.md`: two predictions that are not counted, then five items, each
 * in three steps. The first two steps must be right before the next opens, so they have
 * `Reyna aftur` and no `Næsta`; the name has the practice loop's one second try.
 *
 * An item counts when the chain was right within two tries, the end on the first (there
 * are only two ends, so a second try says nothing), and the name before it was printed.
 * No name, chain or number is stored anywhere: `utils/skeleton.ts` reads them off the
 * drawing, and off the chain the student traced.
 */

export const CHAIN_TITLE = 'Lengsta keðjan';

/** The two predictions that open the section. */
const PREDICTIONS = 2;

/** The numbers along a chain, counted from one of its ends. */
function numbersFrom(chain: readonly string[], from: string): Map<string, number> {
  const ordered = from === chain[0] ? chain : [...chain].reverse();
  return new Map(ordered.map((id, i) => [id, i + 1]));
}

// ---------------------------------------------------------------------------------------
// The two predictions. Everything they say is read off their drawings.
// ---------------------------------------------------------------------------------------

const P1_CHAIN = longestChains(PREDICT_CHAIN)[0];
/** The straight row, the chain, and every carbon: what a student might count. */
export const CHAIN_LENGTH_OPTIONS = [
  longestStraightRun(PREDICT_CHAIN),
  P1_CHAIN.length,
  PREDICT_CHAIN.carbons.length,
];

const P2_ROW = new Map(PREDICT_NUMBERING.carbons.map((c) => [c.id, c]));
/** Of its longest chains, the one drawn straight across. */
const P2_CHAIN = longestChains(PREDICT_NUMBERING).find((chain) =>
  chain.every((id) => P2_ROW.get(id)!.row === P2_ROW.get(chain[0])!.row)
)!;
const P2_NAME = nameSkeleton(PREDICT_NUMBERING, P2_CHAIN);
const P2_LEFT = P2_ROW.get(P2_CHAIN[0])!.col < P2_ROW.get(P2_CHAIN.at(-1)!)!.col ? 0 : -1;
const P2_ENDS = [
  { side: 'vinstri', from: P2_CHAIN.at(P2_LEFT)! },
  { side: 'hægri', from: P2_CHAIN.at(P2_LEFT === 0 ? -1 : 0)! },
].map((end) => ({ ...end, locants: locantsFrom(PREDICT_NUMBERING, P2_CHAIN, end.from) }));
const P2_PARTS = nameParts(P2_NAME);
const P2_OTHER = P2_ENDS.find((end) => end.from !== P2_NAME.numbered[0])!;
/** The name the other end of the chain would give: the same molecule, numbered wrong. */
export const NAME_FROM_OTHER_END = `${locantText(P2_OTHER.locants)}-${P2_PARTS.branch}${P2_PARTS.parent}`;
export const NAME_FROM_RIGHT_END = P2_NAME.name;

// ---------------------------------------------------------------------------------------
// One practice item
// ---------------------------------------------------------------------------------------

type Step = 'chain' | 'number' | 'name';
const STEPS: Array<{ id: Step; label: string }> = [
  { id: 'chain', label: 'Keðja' },
  { id: 'number', label: 'Númer' },
  { id: 'name', label: 'Nafn' },
];

const CHIP =
  'min-h-[44px] rounded-lg border-2 px-1 py-2 text-sm font-semibold transition-colors sm:text-base';

interface ItemProps {
  skeleton: Skeleton;
  isLast: boolean;
  wide: boolean;
  /** Called from `Næsta`, with whether the item counts as right. */
  onNext: (counted: boolean, tried: boolean) => void;
}

function ChainItem({ skeleton, isLast, wide, onNext }: ItemProps) {
  const longest = useMemo(() => longestChainLength(skeleton), [skeleton]);
  const [step, setStep] = useKept<Step>('ChainItem.step', 'chain');
  // What the last check of step 1 or 2 found wrong, while it is on screen.
  const [message, setMessage] = useKept<string | null>('ChainItem.message', null);

  const [marked, setMarked] = useKept<ReadonlySet<string>>('ChainItem.marked', new Set());
  const [chain, setChain] = useKept<string[] | null>('ChainItem.chain', null);
  const [chainTries, setChainTries] = useKept('ChainItem.chainTries', 0);

  const [end, setEnd] = useKept<string | null>('ChainItem.end', null);
  const [numberTries, setNumberTries] = useKept('ChainItem.numberTries', 0);

  const [pick, setPick] = useKept<NamePick>('ChainItem.pick', EMPTY_PICK);
  const [nameTries, setNameTries] = useKept('ChainItem.nameTries', 0);
  const [answered, setAnswered] = useKept('ChainItem.answered', false);

  // Everything about the name comes from the chain the student traced.
  const named = useMemo(() => (chain ? nameSkeleton(skeleton, chain) : null), [skeleton, chain]);
  const rightLocants = named ? named.groups[0].locants : [];
  const otherLocants = useMemo(
    () => (chain && named ? locantsFrom(skeleton, chain, named.numbered.at(-1)!) : []),
    [skeleton, chain, named]
  );
  const locantOptions = useMemo(
    () => (named ? locantChoices(named.groups[0].locants, otherLocants) : []),
    [named, otherLocants]
  );
  const nameRight = named !== null && wrongParts(named, pick).length === 0;
  const canRetryName = answered && !nameRight && nameTries === 1;
  const namePrinted = answered && !nameRight && nameTries >= 2;
  const counted = nameRight && chainTries <= 2 && numberTries === 1;

  const promptRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const chipsId = useId();

  // A verdict: the least scroll that shows it with its action row, and focus on it.
  useRevealAfterCommit(answered || message !== null, () => ({
    bottom: actionsRef.current,
    tops: [promptRef.current, drawingRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));

  // A step passed: the next one's prompt says so, and focus moves to it.
  const [moves, setMoves] = useKept('ChainItem.moves', 0);
  const shownMoves = useRef(moves);
  useLayoutEffect(() => {
    if (shownMoves.current === moves) return;
    shownMoves.current = moves;
    revealSpan(actionsRef.current, [promptRef.current]);
    focusTarget(promptRef.current);
  }, [moves]);

  // "Reyna aftur": focus goes back to the control, not to <body>.
  const [retries, setRetries] = useKept('ChainItem.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    const control = trayRef.current ?? drawingRef.current;
    revealSpan(actionsRef.current, [control]);
    focusTarget(control);
  }, [retries]);

  const armKey = `${step}:${chainTries}:${numberTries}:${nameTries}:${answered}:${message !== null}`;
  const armed = useArmedAfter(400, armKey);
  // Athuga comes back where "Reyna aftur" was: a double tap must not check the same
  // marks again.
  const afterRetry = useArmedSince(400);

  const toggleMark = (id: string) =>
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const checkChain = () => {
    const trace = traceChain(skeleton, marked);
    if (trace.kind === 'empty') return;
    const tries = chainTries + 1;
    setChainTries(tries);
    if (trace.kind === 'chain' && trace.path.length === longest) {
      setChain(trace.path);
      setStep('number');
      setMoves((n) => n + 1);
      return;
    }
    setMessage(
      chainHint(
        trace.kind === 'chain' ? { kind: 'chain', length: trace.path.length } : trace,
        longest,
        tries
      )
    );
  };

  const checkNumber = () => {
    if (!chain || !named || end === null) return;
    setNumberTries((n) => n + 1);
    if (end === named.numbered[0]) {
      setStep('name');
      setMoves((n) => n + 1);
      return;
    }
    setMessage(numberingHint(locantsFrom(skeleton, chain, end), rightLocants));
  };

  const retryStep = () => {
    afterRetry.mark();
    setMessage(null);
    // Two ends only: the wrong one is cleared, so the student picks before checking again.
    if (step === 'number') setEnd(null);
    setRetries((n) => n + 1);
  };

  const checkName = () => {
    setAnswered(true);
    setNameTries((n) => n + 1);
  };
  const retryName = () => {
    setAnswered(false);
    setRetries((n) => n + 1);
  };

  // ------------------------------------------------------------------------------------
  // The parts of the screen
  // ------------------------------------------------------------------------------------

  const stepNumber = STEPS.findIndex((s) => s.id === step) + 1;
  const passed =
    step === 'number'
      ? `Rétt: lengsta keðjan hefur ${longest} kolefni.`
      : step === 'name'
        ? rightLocants.length === 1
          ? 'Rétt: hliðarhópurinn fær lægstu töluna.'
          : 'Rétt: hliðarhóparnir fá lægstu tölurnar.'
        : null;
  const question =
    step === 'chain'
      ? 'Merktu öll kolefnin í lengstu keðjunni.'
      : step === 'number'
        ? 'Frá hvorum enda er keðjan númeruð?'
        : 'Hvað heitir sameindin?';
  const help =
    step === 'chain'
      ? 'Ýttu á kolefni til að merkja það. Ýttu aftur til að taka merkið af.'
      : step === 'number'
        ? 'Ýttu á endann sem á að fá töluna 1.'
        : 'Veldu tölur, hliðarhóp og keðju.';

  const prompt = (
    <div
      ref={promptRef}
      data-item-start
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <ol aria-hidden="true" className="mb-2 flex gap-2 text-xs font-semibold">
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            className={`rounded-full px-2 py-0.5 ${
              s.id === step
                ? 'bg-teal-700 text-white'
                : i + 1 < stepNumber
                  ? 'bg-teal-50 text-teal-800'
                  : 'bg-warm-100 text-warm-600'
            }`}
          >
            {i + 1}. {s.label}
          </li>
        ))}
      </ol>
      <p className="sr-only">
        Skref {stepNumber} af {STEPS.length}.
      </p>
      {passed && <p className="mb-1 text-sm font-semibold text-green-700">{passed}</p>}
      <p className="text-lg font-medium text-warm-800">{question}</p>
      <p className="mt-1 text-sm text-warm-600">{help}</p>
    </div>
  );

  const locked = message !== null;
  const status =
    step === 'chain'
      ? marked.size === 0
        ? 'Ekkert kolefni merkt.'
        : `${marked.size} kolefni merkt.`
      : step === 'number' && chain && end
        ? numberingStatus(locantsFrom(skeleton, chain, end))
        : '';

  const drawing = (
    <div className="rounded-xl bg-white p-4 shadow-lg phone:p-3">
      {step === 'chain' && (
        <SkeletonView
          rootRef={drawingRef}
          skeleton={skeleton}
          label={
            locked
              ? 'Kolefnisgrind sameindarinnar með merkingum þínum.'
              : 'Kolefnisgrind sameindarinnar. Hvert kolefni er hnappur.'
          }
          marked={marked}
          onTap={locked ? undefined : toggleMark}
        />
      )}
      {step === 'number' && chain && (
        <SkeletonView
          rootRef={drawingRef}
          skeleton={skeleton}
          label={
            locked
              ? 'Lengsta keðjan, númeruð frá endanum sem þú valdir.'
              : 'Lengsta keðjan er merkt. Endar hennar eru hnappar.'
          }
          chain={chain}
          numbers={end ? numbersFrom(chain, end) : undefined}
          choose={[chain[0], chain.at(-1)!]}
          chosen={end}
          onTap={locked ? undefined : setEnd}
        />
      )}
      {step === 'name' && chain && named && (
        <SkeletonView
          rootRef={drawingRef}
          skeleton={skeleton}
          label={describeNumbered(named)}
          chain={chain}
          numbers={numbersFrom(chain, named.numbered[0])}
          compact={!wide}
        />
      )}
      {step !== 'name' && (
        <p role="status" className="mt-2 min-h-5 text-center text-sm text-warm-700">
          {status}
        </p>
      )}
    </div>
  );

  const chips = (heading: string, part: keyof NamePick, options: readonly string[]) => (
    <div>
      {/* The row's name. On a phone it is read out and not shown, so the three rows fit
          above Athuga; what a row holds says what it is. */}
      <div id={`${chipsId}-${part}`} className="mb-1 text-xs text-warm-600 phone:sr-only">
        {heading}
      </div>
      <div role="group" aria-labelledby={`${chipsId}-${part}`} className="grid grid-cols-4 gap-2">
        {options.map((option) => {
          const on = pick[part] === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => setPick((prev) => ({ ...prev, [part]: on ? null : option }))}
              className={`${CHIP} ${
                on
                  ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                  : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );

  const slot = (value: string | null) => (
    <span
      className={`inline-block min-w-10 rounded border-b-2 px-1 text-center ${
        value ? 'border-teal-700 text-warm-900' : 'border-warm-300 text-warm-500'
      }`}
    >
      {value ?? '…'}
    </span>
  );

  // The name as picked so far, and the chips it is picked from. Once the name is checked
  // the chips go, so the verdict and the action row stand where they were: at 1366 by 768
  // and at 360 by 640 both are then on screen.
  const tray = step === 'name' && (
    <div
      ref={trayRef}
      role="group"
      tabIndex={-1}
      aria-label="Hlutar nafnsins"
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <p aria-hidden="true" className="text-center text-lg font-semibold">
        {slot(pick.locants)}
        <span className="mx-0.5 text-warm-500">-</span>
        {slot(pick.branch)}
        {slot(pick.parent)}
      </p>
      <p role="status" className="sr-only">
        Nafnið núna: {pickedName(pick, 'eyða')}
      </p>
      {!answered && (
        <div className="mt-3 space-y-2 phone:mt-2">
          {chips('Tölur', 'locants', locantOptions)}
          {chips('Hliðarhópur', 'branch', BRANCH_CHOICES)}
          {chips('Keðja', 'parent', PARENT_CHOICES)}
        </div>
      )}
    </div>
  );

  let verdict: ReactNode = null;
  if (message !== null) {
    verdict = (
      <FeedbackPanel
        feedback={{ isCorrect: false, explanation: message }}
        config={{ showExplanation: true }}
      />
    );
  } else if (answered && named) {
    const reason = nameRight
      ? `${named.name}. ${explainName(named, otherLocants)}`
      : namePrinted
        ? `Rétt nafn er ${named.name}. ${explainName(named, otherLocants)}`
        : `Nafnið ${pickedName(pick)} á ekki við þessa sameind. ${nameHint(named, pick)}`;
    verdict = (
      <FeedbackPanel
        feedback={{ isCorrect: nameRight, explanation: reason }}
        explanationView={<WholeNames>{reason}</WholeNames>}
        config={{ showExplanation: true }}
      />
    );
  }
  const feedback = verdict && (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      {verdict}
    </div>
  );

  const actions = (
    <div ref={actionsRef}>
      {step === 'name' ? (
        <PracticeActions
          run={{ answered, canRetry: canRetryName, isLast, armKey }}
          onCheck={checkName}
          onRetry={retryName}
          onNext={() => onNext(counted, chainTries + numberTries + nameTries > 3)}
          canCheck={isComplete(pick)}
        />
      ) : (
        // The chain and its numbering must be right before the name opens, so these two
        // steps have no Næsta: a wrong answer is tried again.
        <div className="flex gap-3 phone:gap-2">
          {message !== null ? (
            <ActionButton key="retry" kind="help" onClick={armed(retryStep)}>
              Reyna aftur
            </ActionButton>
          ) : (
            <ActionButton
              key="check"
              onClick={afterRetry.guard(step === 'chain' ? checkChain : checkNumber)}
              disabled={step === 'chain' ? marked.size === 0 : end === null}
            >
              Athuga
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );

  // On a laptop the drawing sits on the left and everything that changes on the right,
  // so the verdict and the action row are on screen at 1366 by 768.
  if (wide) {
    return (
      <div className="grid grid-cols-[3fr_2fr] items-start gap-4">
        <div className="space-y-3">{drawing}</div>
        <div className="space-y-3">
          {prompt}
          {tray}
          {feedback}
          {actions}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3 phone:space-y-2">
      {prompt}
      {drawing}
      {tray}
      {feedback}
      {actions}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The section
// ---------------------------------------------------------------------------------------

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function ChainScreen({ onComplete, onBack }: Props) {
  const wide = useIsWide();
  const [items, setItems] = useKept('ChainScreen.items', () => drawChainRun());
  // Where the student is: the two predictions, then the items.
  const [place, setPlace] = useKept('ChainScreen.place', 0);
  const [done, setDone] = useKept('ChainScreen.done', false);
  const total = items.length;
  const notes = useRunRecord(total, { question: (i) => `Hvað heitir sameind ${i + 1}?` });
  const { correctCount: correct } = notes;

  const cardRef = useItemTop<HTMLDivElement>(place, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const index = place - PREDICTIONS;

  // The result is recorded as its screen opens.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correct, total);
  }, [done, correct, total]);

  const next = (counted: boolean, tried: boolean) => {
    notes.note(index, { right: counted, tried });
    const to = notes.following(index);
    if (to === null) setDone(true);
    else setPlace(PREDICTIONS + to);
  };

  const again = () => {
    // The predictions are a once-only opening: a second run starts at the first item.
    const { fresh, index: from } = notes.restart();
    if (fresh) setItems(drawChainRun());
    setPlace(PREDICTIONS + from);
    setDone(false);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <ResultScreen
          title={CHAIN_TITLE}
          correct={correct}
          total={total}
          onMenu={onBack}
          onAgain={again}
        />
      </div>
    );
  }

  const [straight, longest, all] = CHAIN_LENGTH_OPTIONS;

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>
      <SectionBar
        title={CHAIN_TITLE}
        onBack={onBack}
        position={{ current: place + 1, total: PREDICTIONS + total }}
      />
      <div ref={cardRef}>
        {place === 0 && (
          <PredictionStep
            key="chain"
            setup={
              <>
                <p className="mb-3 text-sm text-warm-700">
                  Þetta er kolefnisgrind alkana. Aðeins kolefnin eru teiknuð og strikin á milli
                  þeirra eru tengin.
                </p>
                <SkeletonView
                  skeleton={PREDICT_CHAIN}
                  label={`Kolefnisgrind með ${all} kolefnum. ${straight} kolefni eru í láréttri röð. Niður úr öðru kolefninu frá vinstri ganga tvö kolefni, hvort á eftir öðru.`}
                />
              </>
            }
            question="Hvað eru mörg kolefni í lengstu keðjunni?"
            options={CHAIN_LENGTH_OPTIONS.map((n) => ({ id: String(n), label: `${n} kolefni` }))}
            outcome={String(longest)}
            explanation={
              <>
                Keðja má beygja fyrir horn. Lengsta óslitna röðin hefur {longest} kolefni, þó að
                aðeins {straight} séu teiknuð í beinni línu. Kolefnið sem eftir er situr á keðjunni
                sem hliðarhópur. Það skiptir engu hvernig sameindin er teiknuð: nafnið ræðst af
                lengstu keðjunni.
              </>
            }
            onDone={() => setPlace(1)}
          >
            <SkeletonView
              skeleton={PREDICT_CHAIN}
              chain={P1_CHAIN}
              label={`Sama grind með lengstu keðjuna merkta: ${longest} kolefni, frá hægri enda raðarinnar, fyrir hornið og niður. Kolefnið lengst til vinstri er hliðarhópur.`}
            />
          </PredictionStep>
        )}

        {place === 1 && (
          <PredictionStep
            key="numbering"
            setup={
              <>
                <p className="mb-3 text-sm text-warm-700">
                  Lengsta keðjan í þessari sameind hefur {P2_NAME.chainLength} kolefni (
                  {P2_PARTS.parent}) og á henni er einn hliðarhópur með einu kolefni (
                  {P2_PARTS.branch}). Talan fremst í nafninu segir við hvaða kolefni hliðarhópurinn
                  er tengdur.
                </p>
                <SkeletonView
                  skeleton={PREDICT_NUMBERING}
                  chain={P2_CHAIN}
                  label={`Kolefnisgrind: ${P2_NAME.chainLength} kolefni í láréttri röð og eitt kolefni niður úr fjórða kolefninu frá vinstri.`}
                />
              </>
            }
            question="Hvað heitir sameindin?"
            options={[
              { id: 'other', label: NAME_FROM_OTHER_END },
              { id: 'right', label: NAME_FROM_RIGHT_END },
              { id: 'both', label: 'Bæði nöfnin eru rétt' },
            ]}
            outcome="right"
            explanation={
              <>
                Hver sameind á eitt nafn. Keðjan er númeruð frá þeim enda sem gefur hliðarhópnum
                lægri tölu, svo að sameindin heitir{' '}
                <WholeNames>{`${NAME_FROM_RIGHT_END}.`}</WholeNames>
              </>
            }
            onDone={() => setPlace(PREDICTIONS)}
          >
            <div className="flex flex-wrap justify-center gap-4">
              {P2_ENDS.map((end) => (
                <figure key={end.side} className="text-center">
                  <SkeletonView
                    compact
                    skeleton={PREDICT_NUMBERING}
                    chain={P2_CHAIN}
                    numbers={numbersFrom(P2_CHAIN, end.from)}
                    label={`Keðjan númeruð frá ${end.side}: hliðarhópurinn er tengdur við kolefni ${end.locants[0]}.`}
                  />
                  <figcaption className="mt-1 text-xs text-warm-700">
                    Talið frá {end.side}: hliðarhópur á kolefni {end.locants[0]}
                  </figcaption>
                </figure>
              ))}
            </div>
          </PredictionStep>
        )}

        {place >= PREDICTIONS && (
          <ChainItem
            key={`${place}`}
            skeleton={items[index]}
            isLast={index + 1 >= total}
            wide={wide}
            onNext={next}
          />
        )}
      </div>
    </div>
  );
}
