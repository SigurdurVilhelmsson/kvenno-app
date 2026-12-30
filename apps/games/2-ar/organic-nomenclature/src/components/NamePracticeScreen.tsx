import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
  useRunRecord,
} from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { readFamilies } from '@shared/engine/families';
import {
  nameMolecule,
  nitrogenGroupsOf,
  numberingsOf,
  partsWith,
  type Parent,
} from '@shared/engine/iupac';
import type { Molecule } from '@shared/engine/molecule';
import { capitalised } from '@shared/engine/organicStems';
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

import type { Practice } from '../data/naming-practice';
import {
  bondCount,
  bondWords,
  chipLabel,
  describeMarked,
  describeNumbered,
  emptyPicks,
  explainName,
  firstEmpty,
  hasNumbers,
  hyphensBefore,
  isComplete,
  isRightName,
  isRightOrder,
  nameHint,
  NO_NUMBER,
  numberingStatus,
  numbersOf,
  orderFrom,
  orderHint,
  parentHint,
  pickedName,
  ringOneNote,
  secondsOf,
  startsOf,
  traceParent,
  trayFor,
  type Slot,
  type SlotKind,
} from '../utils/nameSlots';
import { OPENINGS, type Opening } from './NamingOpenings';
import { WholeNames } from './WholeNames';

/**
 * A practice on naming from a drawing, for what the class's naming booklet teaches beyond
 * the unbranched chain: two kinds of side group on one chain, rings, double and triple
 * bonds with side groups, benzene, the families of groups with oxygen and nitrogen, and
 * halogens. One screen serves every such practice; the molecules and the predictions before
 * them (`NamingOpenings.tsx`) are its only difference.
 *
 * Each molecule is named in three steps, as in Lengsta keðjan, and each step is checked
 * before the next opens, since a name built on the wrong carbons teaches nothing:
 *
 *  1. mark the carbons the name is built on (the longest chain, or the ring);
 *  2. number them (the end that gets 1; on a ring, carbon 1 and then carbon 2);
 *  3. build the name part by part, from left to right.
 *
 * The first two steps have `Reyna aftur` and no `Næsta`. The name has the two tries every
 * practice has. Every name, chip, hint and explanation is worked out from the structure
 * (`@shared/engine/iupac.ts`, `utils/nameSlots.ts`): this file holds no name of a molecule.
 *
 * An item counts when the chain or ring was right within two tries, the numbering on the
 * first try (within two on a ring, where there are more than two ways to number), and the
 * name before it was printed.
 */

// ---------------------------------------------------------------------------------------
// One molecule: its three steps
// ---------------------------------------------------------------------------------------

type Step = 'parent' | 'number' | 'name';

const CHIP =
  'min-h-[44px] rounded-lg border-2 px-1 py-2 text-sm font-semibold transition-colors sm:text-base';

const SLOT_WORD: Record<SlotKind, string> = {
  locants: 'Tölur',
  group: 'Hliðarhópur',
  stem: 'Keðja',
  ending: 'Ending',
  suffix: 'Aðalhópur',
  alkyl: 'Hópur við súrefnið',
};

interface ItemProps {
  mol: Molecule;
  isLast: boolean;
  wide: boolean;
  onNext: (counted: boolean, tried: boolean) => void;
}

function NameItem({ mol, isLast, wide, onNext }: ItemProps) {
  const named = useMemo(() => nameMolecule(mol), [mol]);
  const hasRing = mol.rings.length > 0;
  // The double and triple bonds the drawing shows, as the texts of the steps speak of them.
  const bonds = useMemo(() => bondCount(mol), [mol]);
  const bondWord = bondWords(bonds);
  const bondsIn = bondWord ? ` sem ${bondWord.nom} ${bondWord.plural ? 'eru' : 'er'} í` : '';
  // The group the name ends on, where the molecule has one: it decides the chain and the numbers.
  const families = useMemo(() => readFamilies(mol), [mol]);
  const main = families.principal;
  /** A side group on a nitrogen has `N` where one on the chain has a number. */
  const onNitrogen = nitrogenGroupsOf(mol).length > 0;
  // One side group alone on a ring is named without a number: there is nothing to number.
  const numbered = hasNumbers(named.parts);
  const steps: { id: Step; label: string }[] = [
    { id: 'parent', label: hasRing ? 'Hringur eða keðja' : 'Keðja' },
    ...(numbered ? [{ id: 'number' as const, label: 'Númer' }] : []),
    { id: 'name', label: 'Nafn' },
  ];

  const [step, setStep] = useKept<Step>('NameItem.step', 'parent');
  /** What the last check of step 1 or 2 found wrong, until `Reyna aftur`. */
  const [message, setMessage] = useKept<string | null>('NameItem.message', null);
  const [marked, setMarked] = useKept<ReadonlySet<number>>('NameItem.marked', new Set());
  const [parent, setParent] = useKept<Parent | null>('NameItem.parent', null);
  const [parentTries, setParentTries] = useKept('NameItem.parentTries', 0);
  const [first, setFirst] = useKept<number | null>('NameItem.first', null);
  const [second, setSecond] = useKept<number | null>('NameItem.second', null);
  const [numberTries, setNumberTries] = useKept('NameItem.numberTries', 0);
  /** The numbering, once it is right. */
  const [order, setOrder] = useKept<number[] | null>('NameItem.order', null);
  const [picks, setPicks] = useKept<(string | null)[]>('NameItem.picks', []);
  /** A slot the student opened again; otherwise the first empty one is open. */
  const [opened, setOpened] = useKept<number | null>('NameItem.opened', null);
  const [nameTries, setNameTries] = useKept('NameItem.nameTries', 0);
  const [answered, setAnswered] = useKept('NameItem.answered', false);

  /** The numbering as picked in step 2, while it is being picked. */
  const trial = parent && first !== null ? orderFrom(parent, first, second ?? undefined) : null;
  const parts = useMemo(
    () => (parent && order ? partsWith(mol, parent, order) : null),
    [mol, parent, order]
  );
  const tray = useMemo(
    () => (parent && parts ? trayFor(mol, parent, parts) : null),
    [mol, parent, parts]
  );
  const slots = tray?.slots ?? [];
  const active = answered ? -1 : (opened ?? firstEmpty(picks));
  const nameRight = isRightName(slots, picks);
  const canRetryName = answered && !nameRight && nameTries === 1;
  const namePrinted = answered && !nameRight && nameTries >= 2;
  const counted = nameRight && parentTries <= 2 && numberTries <= (parent?.kind === 'ring' ? 2 : 1);

  const promptRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const chipsId = useId();

  // A verdict: the least scroll that shows it with its action row, and focus on it.
  useRevealAfterCommit(answered || message !== null, () => ({
    bottom: actionsRef.current,
    tops: [promptRef.current, drawingRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));

  // A step passed: the next one's prompt says so, and focus moves to it.
  const [moves, setMoves] = useKept('NameItem.moves', 0);
  const shownMoves = useRef(moves);
  useLayoutEffect(() => {
    if (shownMoves.current === moves) return;
    shownMoves.current = moves;
    revealSpan(actionsRef.current, [promptRef.current]);
    focusTarget(promptRef.current);
  }, [moves]);

  // "Reyna aftur": focus goes back to the control, not to <body>.
  const [retries, setRetries] = useKept('NameItem.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    const control = trayRef.current ?? drawingRef.current;
    revealSpan(actionsRef.current, [control]);
    focusTarget(control);
  }, [retries]);

  // A chip picked: its chips give way to the next slot's, so focus moves to that slot's
  // chips, whose label says which part of the name they are. Once the name is whole there
  // are no chips, and focus moves to the name itself instead of falling away.
  const [chosen, setChosen] = useKept('NameItem.chosen', 0);
  const shownChosen = useRef(chosen);
  useLayoutEffect(() => {
    if (shownChosen.current === chosen) return;
    shownChosen.current = chosen;
    focusTarget(chipsRef.current ?? trayRef.current);
  }, [chosen]);

  const armKey = `${step}:${parentTries}:${numberTries}:${nameTries}:${answered}:${message !== null}`;
  const armed = useArmedAfter(400, armKey);
  // Athuga comes back where "Reyna aftur" was: a double tap must not check the same
  // marks again.
  const afterRetry = useArmedSince(400);

  const toggleMark = (id: number) =>
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openName = (on: Parent, numbering: number[]) => {
    setOrder(numbering);
    setPicks(emptyPicks(trayFor(mol, on, partsWith(mol, on, numbering)).slots));
    setStep('name');
  };

  const checkParent = () => {
    if (marked.size === 0) return;
    const trace = traceParent(mol, named.parents, marked);
    const tries = parentTries + 1;
    setParentTries(tries);
    if (trace.kind === 'right') {
      setParent(trace.parent);
      if (numbered) setStep('number');
      else openName(trace.parent, numberingsOf(mol, trace.parent)[0]);
      setMoves((n) => n + 1);
      return;
    }
    setMessage(parentHint(trace, named.parents[0], tries, bonds, main));
  };

  const tapNumber = (id: number) => {
    if (!parent) return;
    if (parent.kind === 'chain' || first === null) {
      setFirst(id);
      setSecond(null);
    } else if (id === first) {
      // Carbon 1 pressed again: start over.
      setFirst(null);
      setSecond(null);
    } else {
      setSecond(id);
    }
  };

  const checkNumber = () => {
    if (!parent || !trial) return;
    setNumberTries((n) => n + 1);
    if (isRightOrder(mol, parent, trial)) {
      openName(parent, trial);
      setMoves((n) => n + 1);
      return;
    }
    setMessage(orderHint(mol, parent, trial));
  };

  const retryStep = () => {
    afterRetry.mark();
    setMessage(null);
    // The wrong numbering is cleared, so the student picks before checking again.
    if (step === 'number') {
      setFirst(null);
      setSecond(null);
    }
    setRetries((n) => n + 1);
  };

  const pick = (chip: string) => {
    if (active < 0) return;
    const next = picks.map((old, index) => (index === active ? chip : old));
    setPicks(next);
    setOpened(null);
    setChosen((n) => n + 1);
  };

  const checkName = () => {
    setOpened(null);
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

  const ring = parent?.kind === 'ring';
  const size = parent?.atoms.length ?? 0;
  const stepNumber = steps.findIndex((s) => s.id === step) + 1;
  const found = ring
    ? `Rétt: nafnið er byggt á hringnum, sem hefur ${size} kolefni.`
    : main
      ? `Rétt: lengsta keðjan sem aðalhópurinn er á hefur ${size} kolefni.`
      : hasRing
        ? `Rétt: lengsta keðjan hefur ${size} kolefni, fleiri en hringurinn.`
        : `Rétt: lengsta keðjan${bondsIn} hefur ${size} kolefni.`;
  const passed =
    step === 'parent'
      ? null
      : step === 'number' || !numbered
        ? found
        : ring
          ? 'Rétt: svona er hringurinn númeraður.'
          : 'Rétt: svona er keðjan númeruð.';
  const question =
    step === 'parent'
      ? main
        ? hasRing
          ? 'Merktu kolefnin sem nafnið er byggt á: hringinn eða keðjuna sem aðalhópurinn er á.'
          : 'Merktu öll kolefnin í lengstu keðjunni sem aðalhópurinn er á.'
        : hasRing
          ? 'Merktu kolefnin sem nafnið er byggt á: hringinn eða lengstu keðjuna.'
          : `Merktu öll kolefnin í lengstu keðjunni${bondsIn}.`
      : step === 'number'
        ? ring
          ? 'Hvernig er hringurinn númeraður?'
          : 'Frá hvorum enda er keðjan númeruð?'
        : 'Hvað heitir sameindin?';
  const help =
    step === 'parent'
      ? 'Ýttu á kolefni til að merkja það. Ýttu aftur til að taka merkið af.'
      : step === 'number'
        ? ring
          ? 'Ýttu á kolefnið sem fær töluna 1 og svo á kolefnið við hliðina sem fær töluna 2.'
          : 'Ýttu á endann sem á að fá töluna 1.'
        : 'Veldu hvern hluta nafnsins, frá vinstri til hægri.';

  const prompt = (
    <div
      ref={promptRef}
      data-item-start
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <ol aria-hidden="true" className="mb-2 flex flex-wrap gap-2 text-xs font-semibold">
        {steps.map((s, i) => (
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
        Skref {stepNumber} af {steps.length}.
      </p>
      {passed && <p className="mb-1 text-sm font-semibold text-green-700">{passed}</p>}
      <p className="text-lg font-medium text-warm-800">{question}</p>
      <p className="mt-1 text-sm text-warm-600">{help}</p>
    </div>
  );

  const locked = message !== null;
  // With such a group the chain is the one the group is on, which need not be the longest.
  const chainWord = main ? 'Keðjan' : 'Lengsta keðjan';
  const status =
    step === 'parent'
      ? marked.size === 0
        ? 'Ekkert kolefni merkt.'
        : `${marked.size} kolefni merkt.`
      : step === 'number' && parent
        ? trial
          ? numberingStatus(mol, parent, trial)
          : first !== null
            ? 'Ýttu nú á kolefnið við hliðina sem fær töluna 2.'
            : ''
        : '';

  const drawing = (
    <div className="rounded-xl bg-white p-4 shadow-lg phone:p-3">
      {step === 'parent' && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={
            locked
              ? 'Grindarmynd sameindarinnar með merkingum þínum.'
              : 'Grindarmynd sameindarinnar. Hvert kolefni er hnappur.'
          }
          marked={marked}
          onTap={locked ? undefined : toggleMark}
        />
      )}
      {step === 'number' && parent && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={
            locked
              ? ring
                ? 'Hringurinn, númeraður eins og þú valdir.'
                : `${chainWord}, númeruð frá endanum sem þú valdir.`
              : ring
                ? 'Hringurinn er merktur. Kolefni hans eru hnappar.'
                : `${chainWord} er merkt. Endar hennar eru hnappar.`
          }
          parent={parent.atoms}
          numbers={trial ? numbersOf(trial) : first !== null ? new Map([[first, 1]]) : undefined}
          choose={ring && first !== null ? [first, ...secondsOf(parent, first)] : startsOf(parent)}
          chosen={[first, second].filter((id): id is number => id !== null)}
          onTap={locked ? undefined : tapNumber}
        />
      )}
      {step === 'name' && parent && order && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={numbered ? describeNumbered(mol, parent, order) : describeMarked(mol, parent)}
          parent={parent.atoms}
          numbers={numbered ? numbersOf(order) : undefined}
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

  // A bond's number has its own word, so that it is not read as a side group's. How many
  // bonds there are is in the drawing, so the word may say it.
  const slotWord = (slot: Slot) =>
    slot.bond
      ? bonds.double > 1 || bonds.triple > 1
        ? 'Tölur tengja'
        : 'Tala tengis'
      : slot.suffix
        ? families.carriers.length > 1
          ? 'Tölur aðalhópa'
          : 'Tala aðalhóps'
        : slot.kind === 'stem' && hasRing
          ? 'Keðja eða hringur'
          : slot.kind === 'locants' && onNitrogen
            ? 'Tölur eða N'
            : SLOT_WORD[slot.kind];
  const hyphens = hyphensBefore(slots, picks);

  // The name as picked so far, one slot for each part, and the chips of the slot that is
  // open. Once the name is checked the chips go, so the verdict and the action row stand
  // where they were: at 1366 by 768 and at 360 by 640 both are then on screen.
  const trayBox = step === 'name' && tray && (
    <div
      ref={trayRef}
      role="group"
      tabIndex={-1}
      aria-label="Hlutar nafnsins"
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <div className="flex flex-wrap items-center justify-center gap-y-1 text-lg font-semibold phone:text-base">
        {slots.map((slot, index) => {
          const value = picks[index];
          const text = value === null ? '…' : chipLabel(value);
          const open = index === active;
          const look = open
            ? 'border-dashed border-teal-700 bg-teal-50 text-warm-900'
            : value === null
              ? 'border-warm-300 text-warm-500'
              : 'border-teal-700 text-warm-900';
          const shape = `inline-flex min-h-11 min-w-10 items-center justify-center rounded border-2 px-1 phone:min-w-8 ${
            value === NO_NUMBER ? 'text-xs font-medium' : ''
          } ${look}`;
          return (
            <Fragment key={index}>
              {hyphens[index] && (
                <span aria-hidden="true" className="mx-0.5 text-warm-500 phone:mx-px">
                  -
                </span>
              )}
              {answered ? (
                <span aria-hidden="true" className={shape}>
                  {text}
                </span>
              ) : (
                <button
                  type="button"
                  data-slot={index}
                  aria-current={open ? 'true' : undefined}
                  aria-label={`Hluti ${index + 1} af ${slots.length}, ${slotWord(
                    slot
                  ).toLowerCase()}: ${value === null ? 'auður' : chipLabel(value)}`}
                  onClick={() => setOpened(index)}
                  className={`${shape} transition-colors`}
                >
                  {text}
                </button>
              )}
            </Fragment>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        Nafnið núna: {pickedName(slots, picks, 'eyða')}
      </p>
      {!answered &&
        (active >= 0 ? (
          <div className="mt-3 phone:mt-2">
            <div id={chipsId} className="mb-1 text-xs text-warm-600">
              Hluti {active + 1} af {slots.length}: {slotWord(slots[active])}
            </div>
            <div
              ref={chipsRef}
              role="group"
              aria-labelledby={chipsId}
              className="grid grid-cols-3 gap-2"
            >
              {tray.chips[active].map((chip) => {
                const on = picks[active] === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    data-chip={chipLabel(chip)}
                    aria-pressed={on}
                    onClick={() => pick(chip)}
                    className={`${CHIP} ${
                      on
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    }`}
                  >
                    {chipLabel(chip)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-center text-sm text-warm-600">
            Ýttu á hluta nafnsins til að breyta honum.
          </p>
        ))}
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
  } else if (answered && parent && parts) {
    const reason = nameRight
      ? [`${capitalised(named.name)}.`, ringOneNote(slots, picks), explainName(mol, parent, parts)]
          .filter(Boolean)
          .join(' ')
      : namePrinted
        ? `Rétt nafn er ${named.name}. ${explainName(mol, parent, parts)}`
        : `Nafnið ${pickedName(slots, picks)} á ekki við þessa sameind. ${nameHint(parent, slots, picks)}`;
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
          onNext={() => onNext(counted, parentTries > 1 || numberTries > 1 || nameTries > 1)}
          canCheck={slots.length > 0 && isComplete(picks)}
        />
      ) : (
        // The chain or ring and its numbering must be right before the name opens, so
        // these two steps have no Næsta: a wrong answer is tried again.
        <div className="flex gap-3 phone:gap-2">
          {message !== null ? (
            <ActionButton key="retry" kind="help" onClick={armed(retryStep)}>
              Reyna aftur
            </ActionButton>
          ) : (
            <ActionButton
              key="check"
              onClick={afterRetry.guard(step === 'parent' ? checkParent : checkNumber)}
              disabled={step === 'parent' ? marked.size === 0 : trial === null}
            >
              Athuga
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );

  // On a laptop the question and the drawing sit on the left and the answer on the right,
  // in the order they are read on a phone. A hint here runs to several lines, and with the
  // question above it the verdict pushed the action row off a 1366 by 768 screen.
  if (wide) {
    return (
      <div className="grid grid-cols-2 items-start gap-4">
        <div className="space-y-3">
          {prompt}
          {drawing}
        </div>
        <div className="space-y-3">
          {trayBox}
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
      {trayBox}
      {feedback}
      {actions}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The section
// ---------------------------------------------------------------------------------------

type SectionStep = { opening: Opening } | { mol: Molecule; index: number };

interface Props {
  practice: Practice;
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function NamePracticeScreen({ practice, onComplete, onBack }: Props) {
  const wide = useIsWide();
  const [done, setDone] = useKept('NamePracticeScreen.done', false);
  const items = practice.molecules;
  const total = items.length;
  const notes = useRunRecord(total, { question: (i) => `Hvað heitir sameind ${i + 1}?` });
  const { correctCount: correct } = notes;
  // A prediction is a once-only opening: a second run is the molecules alone.
  const [first, setFirst] = useKept('NamePracticeScreen.first', true);
  const steps = useMemo<SectionStep[]>(
    () =>
      items.flatMap((mol, index) => [
        ...(first
          ? OPENINGS[practice.id]
              .filter((opening) => (opening.before ?? 0) === index)
              .map((opening) => ({ opening }))
          : []),
        { mol, index },
      ]),
    [items, first, practice.id]
  );
  const [place, setPlace] = useKept('NamePracticeScreen.place', 0);
  const step = steps[place];

  const cardRef = useItemTop<HTMLDivElement>(place, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  // The result is recorded as its screen opens.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correct, total);
  }, [done, correct, total]);

  const next = (index: number, counted: boolean, tried: boolean) => {
    notes.note(index, { right: counted, tried });
    const to = notes.following(index);
    if (to === null) setDone(true);
    // The missed molecules come one after another; the predictions stand only in a first run.
    else setPlace(notes.repeating ? to : place + 1);
  };

  const again = () => {
    setFirst(false);
    setPlace(notes.restart().index);
    setDone(false);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <ResultScreen
          title={practice.title}
          correct={correct}
          total={total}
          onMenu={onBack}
          onAgain={again}
        />
      </div>
    );
  }

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>
      <SectionBar
        title={practice.title}
        onBack={onBack}
        position={{ current: place + 1, total: steps.length }}
      />
      <div ref={cardRef}>
        {'opening' in step ? (
          <PredictionStep
            key={`opening-${place}`}
            setup={step.opening.setup}
            question={step.opening.question}
            options={step.opening.options}
            outcome={step.opening.outcome}
            explanation={step.opening.explanation}
            onDone={() => setPlace(place + 1)}
          >
            {step.opening.shown}
          </PredictionStep>
        ) : (
          <NameItem
            key={`${place}`}
            mol={step.mol}
            isLast={notes.following(step.index) === null}
            wide={wide}
            onNext={(counted, tried) => next(step.index, counted, tried)}
          />
        )}
      </div>
    </div>
  );
}
