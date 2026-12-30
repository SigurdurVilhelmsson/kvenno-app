import { useEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  BlockKey,
  ElementTable,
  ExploreOnward,
  ExplorePage,
  ExtraMark,
  FeedbackPanel,
  HintButton,
  InfoBox,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TableFrame,
  TableSteps,
  Unbroken,
  useExploreOnward,
  useRunWithExtras,
} from '@shared/components';
import { capitalName, elementAt } from '@shared/data/periodic-table';
import { BLOCKS } from '@shared/engine/electrons';
import { useKept } from '@shared/hooks';
import { isEnterPress, useArmedAfter, useArmedSince, useScreenTop } from '@shared/utils';

import {
  BLOKKIR_ITEMS,
  BLOKKIR_TITLE,
  EXAMPLE_Z,
  EXCEPTION,
  EXCEPTION_Z,
  RULE,
  WALK,
  type BlokkirItem,
} from '../data/blokkir';
import {
  blockSeen,
  CAPACITY,
  coreOf,
  fitting,
  hasForm,
  isException,
  isWrittenRight,
  own,
  patternSlip,
  pathText,
  pathTo,
  pickedSlip,
  readWritten,
  regularForm,
  shortForm,
  symbolList,
  unreadableWritten,
  writtenSlip,
} from '../engine/blokkir';
import { PaintedForm, TableNote, WalkCard } from './BlokkirViews';

/** Without `Unbroken`'s marks, for a label that is read aloud. */
const plain = (text: string) => text.replace(/[{}]/g, '');

const isExceptionItem = (item: BlokkirItem) => item.kind === 'write' && isException(item.z);
const REGULAR = BLOKKIR_ITEMS.filter((item) => !isExceptionItem(item));
const EXCEPTIONS = BLOKKIR_ITEMS.filter(isExceptionItem);
const NONE: BlokkirItem[] = [];

/** The noble gases a heavy element's short form can start from; helíum never does. */
const GASES = ['Ne', 'Ar', 'Kr', 'Xe', 'Rn'];

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
  /** Opened from the Year 1 list: the two exceptions follow the result, marked, not counted. */
  exceptionsAsExtras?: boolean;
}

/**
 * Blokkir lotukerfisins: the periodic table read as the order in which subshells fill, for the
 * elements past strontíum that the levels never reach (EFNA3RL05, week 1).
 *
 * The student first walks the table square by square until all four blocks are found, reads how
 * the short form is counted off it, and then goes both ways: writes the configuration of an
 * element, and finds the element of a configuration or of a pattern of valence electrons.
 */
export function BlokkirScreen({ onComplete, onBack, exceptionsAsExtras = false }: Props) {
  const taught = exceptionsAsExtras ? REGULAR : BLOKKIR_ITEMS;
  const extras = exceptionsAsExtras ? EXCEPTIONS : NONE;
  const [page, setPage] = useKept<'walk' | 'rule' | 'practice'>('BlokkirScreen.page', 'walk');
  const [showExtraPage, setShowExtraPage] = useKept('BlokkirScreen.showExtraPage', false);
  const parts = useRunWithExtras(taught.length, extras.length);
  const { inExtras, showResult, correctCount, total } = parts;
  const onExtraPage = inExtras && showExtraPage;
  const screen = page !== 'practice' ? page : onExtraPage ? 'extra-page' : parts.screenKey;

  useScreenTop(screen, { anyWidth: true });
  // The button of each opening page stands where the last page's was.
  const armedPage = useArmedAfter(400, screen);

  // The result is recorded when its screen opens. The Ítarefni leads back to the same result,
  // which is not recorded twice.
  const taughtDone = showResult || inExtras;
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (taughtDone) report.current(correctCount, total);
  }, [taughtDone, correctCount, total]);

  if (page === 'walk') {
    return (
      <div className="mx-auto max-w-6xl">
        <SectionBar title={BLOKKIR_TITLE} onBack={onBack} />
        <Walk onDone={() => setPage('rule')} />
      </div>
    );
  }

  if (page === 'rule') {
    return (
      <div className="mx-auto max-w-6xl">
        <SectionBar title={BLOKKIR_TITLE} onBack={onBack} />
        <RulePage withException={!exceptionsAsExtras} />
        <div className="mx-auto flex max-w-2xl">
          <ActionButton onClick={armedPage(() => setPage('practice'))}>Byrja</ActionButton>
        </div>
      </div>
    );
  }

  if (onExtraPage) {
    return (
      <div className="mx-auto max-w-2xl">
        <SectionBar title={BLOKKIR_TITLE} onBack={onBack} />
        <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
          <h2 className="mb-2 text-xl font-bold text-warm-800">
            {EXCEPTION.heading}
            <ExtraMark afterWords className="ml-2 align-middle" />
          </h2>
          <Exception />
        </div>
        <div className="flex">
          <ActionButton onClick={armedPage(() => setShowExtraPage(false))}>Byrja</ActionButton>
        </div>
      </div>
    );
  }

  if (showResult) {
    return (
      <ResultScreen
        title={BLOKKIR_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={parts.restart}
        onExtras={
          parts.extraCount > 0
            ? () => {
                setShowExtraPage(true);
                parts.openExtras();
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <SectionBar
        title={BLOKKIR_TITLE}
        onBack={onBack}
        position={{ current: parts.run.index + 1, total: parts.run.total }}
      />
      <Practice
        key={parts.screenKey}
        run={parts.run}
        items={inExtras ? extras : taught}
        extra={inExtras}
      />
    </div>
  );
}

// --- The walk ---

/**
 * The table with nothing on it but symbols. The student paints it by walking, and a block fills
 * with its colour once its first and last square are found, which is what gives its width.
 */
function Walk({ onDone }: { onDone: () => void }) {
  const [z, setZ] = useKept('Walk.z', 1);
  const [visited, setVisited] = useKept<ReadonlySet<number>>('Walk.visited', () => new Set([1]));
  const seen = useMemo(
    () => Object.fromEntries(BLOCKS.map((block) => [block, blockSeen(visited, block)])),
    [visited]
  );
  const done = BLOCKS.every((block) => seen[block] === 'width');
  // Focus stays where it is: a student who has found the last block may go on walking.
  const { viewRef, boxRef, buttonRef } = useExploreOnward(done, false);

  const go = (to: number) => {
    setZ(to);
    setVisited((now) => new Set(now).add(to));
  };

  return (
    <ExplorePage
      heading={WALK.heading}
      body={WALK.body}
      view={
        <div ref={viewRef}>
          <ElementTable
            label="Lotukerfið: veldu frumefni"
            picked={z}
            onPick={go}
            painted={(at) => visited.has(at) || seen[elementAt(at).block] === 'width'}
          />
          <TableNote>{WALK.fRows}</TableNote>
        </div>
      }
    >
      <div className="space-y-2 phone:mt-2 phone:space-y-1.5 sm:mt-3">
        <WalkCard z={z} />
        <TableSteps z={z} onPick={go} />
        <BlockKey
          shown={(block) => seen[block] !== 'no'}
          text={(block) => (seen[block] === 'width' ? `${CAPACITY[block]} reitir` : WALK.widthLeft)}
          unshown={WALK.notFound}
        />
      </div>
      {done && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          {WALK.found}
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

// --- The rule ---

function RulePage({ withException }: { withException: boolean }) {
  const example = elementAt(EXAMPLE_Z);
  const core = coreOf(EXAMPLE_Z)!;
  const path = new Set(pathTo(EXAMPLE_Z));
  return (
    <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 lg:grid lg:grid-cols-[3fr_2fr] lg:gap-x-6 phone:mb-3 phone:p-3">
      <div>
        <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{RULE.heading}</h2>
        <p className="mb-3 mt-1 text-warm-700 phone:text-sm">{RULE.lead}</p>
        <ElementTable
          label={`Lotukerfið. Reitirnir á eftir ${core.symbol} að ${example.symbol} eru litaðir: ${plain(pathText(EXAMPLE_Z))}.`}
          painted={(z) => path.has(z)}
          asked={EXAMPLE_Z}
        />
        <TableNote>{RULE.lanthanum}</TableNote>
      </div>
      <div className="mt-3 space-y-3 lg:mt-0">
        <InfoBox heading={`Dæmi: ${example.name} (${example.symbol})`} level={3}>
          <p>
            Sætistalan er {EXAMPLE_Z}. Eðalgasið á undan er {elementAt(core.z).name} ({core.symbol}
            ), með sætistöluna {core.z}, svo {EXAMPLE_Z - core.z} rafeindir bætast við.
          </p>
          <p className="mt-1">
            <Unbroken text={`Á leiðinni eru ${pathText(EXAMPLE_Z)}.`} />
          </p>
          <p className="mt-2 text-center text-lg text-warm-800">
            <PaintedForm z={EXAMPLE_Z} />
          </p>
        </InfoBox>
        <InfoBox kind="remember">{RULE.numbers}</InfoBox>
        {withException && <Exception />}
      </div>
    </div>
  );
}

function Exception() {
  return (
    <InfoBox kind="watch">
      <p>{EXCEPTION.text}</p>
      <dl className="my-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt>Reglan gæfi</dt>
        <dd className="whitespace-nowrap font-mono">{regularForm(EXCEPTION_Z)}</dd>
        <dt>Rétt er</dt>
        <dd className="whitespace-nowrap font-mono font-bold">{shortForm(EXCEPTION_Z)}</dd>
      </dl>
      <p>{EXCEPTION.others}</p>
    </InfoBox>
  );
}

// --- The practice ---

const HINTS: Record<BlokkirItem['kind'], string> = {
  write:
    'Teldu reitina frá eðalgasinu að frumefninu, blokk fyrir blokk. Hávísirinn segir hve marga reiti þú taldir í blokkinni.',
  find: 'Frumefnið er í lotunni á eftir eðalgasinu. Undirhvolfið sem fyllist síðast segir í hvaða blokk það er og hávísirinn hve langt inn í blokkina.',
  pattern:
    'Síðasta undirhvolfið í mynstrinu segir í hvaða blokk frumefnið er og hávísirinn hve langt inn í blokkina. n getur verið hvaða lota sem er.',
};

/** The parts of a verdict's reason, each on a line of its own. */
const lines = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('\n');

const answersOf = (item: BlokkirItem): number[] =>
  item.kind === 'pattern' ? fitting(item.pattern) : [item.z];

function Practice({
  run,
  items,
  extra,
}: {
  run: ReturnType<typeof useRunWithExtras>['run'];
  items: readonly BlokkirItem[];
  extra: boolean;
}) {
  const { index, answered } = run;
  const item = items[index];
  const [gas, setGas] = useKept<string | null>('Practice.gas', null);
  const [text, setText] = useKept('Practice.text', '');
  const [picked, setPicked] = useKept<number | null>('Practice.picked', null);
  const [invalid, setInvalid] = useKept<string | null>('Practice.invalid', null);
  const [hint, setHint] = useKept('Practice.hint', false);
  const [retries, setRetries] = useKept('Practice.retries', 0);
  const fieldRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const answers = answersOf(item);
  const written = readWritten(text, gas);
  /** The answer may be printed: after a right one, or a second wrong one. */
  const out = answered && (run.isRight || run.showAnswer);
  const canCheck = item.kind === 'write' ? text.trim() !== '' : picked !== null;

  // Focus goes to the field after `Reyna aftur`, so a held Enter there would spend the second
  // try on the same text; the action row's own guard covers its buttons alone.
  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (item.kind !== 'write') {
      run.check(answers.includes(picked!));
      return;
    }
    const unreadable = unreadableWritten(written);
    setInvalid(unreadable);
    if (unreadable) return;
    // A bracket typed in the field is the gas picked over it, from here on.
    if (written.core !== gas) setGas(written.core);
    run.check(isWrittenRight(written, item.z));
  });
  const retry = () => {
    afterRetry.mark();
    run.retry();
    setRetries((n) => n + 1);
  };
  const next = () => {
    setGas(null);
    setText('');
    setPicked(null);
    setInvalid(null);
    setHint(false);
    run.next();
  };

  const markedException = isExceptionItem(item) && out;

  const slip = (): string => {
    if (item.kind === 'write') return writtenSlip(written, item.z);
    return item.kind === 'find' ? pickedSlip(picked!, item.z) : patternSlip(picked!);
  };
  const reason = (): string => {
    if (!out) return slip();
    if (item.kind === 'pattern') {
      const fits = symbolList(answers);
      return lines(
        ...(run.isRight
          ? [`Mynstrið á við ${fits}.`]
          : [`Rétt svar, eitt af þessum: ${fits}`, slip()]),
        item.note
      );
    }
    const { z } = item;
    const right = item.kind === 'write' ? shortForm(z) : capitalName(elementAt(z));
    return lines(
      ...(run.isRight ? [hasForm(z)] : [`Rétt svar: {${right}}`, slip()]),
      // The squares give the regular filling, which an exception's own numbers differ from.
      isException(z) ? undefined : `Á eftir ${coreOf(z)!.symbol} eru ${pathText(z)}.`,
      item.note
    );
  };

  // Once the answer is out the table shows the way to it: the squares counted, in their colours.
  const path = new Set(out ? (item.kind === 'pattern' ? answers : pathTo(item.z)) : []);

  return (
    <TableFrame
      itemKey={String(index)}
      answered={answered}
      retries={retries}
      retryFocus={() =>
        item.kind === 'write'
          ? fieldRef.current
          : (tableRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? null)
      }
      picked={picked === null ? null : String(picked)}
      tableShrinks
      tableLast={item.kind === 'write'}
      prompt={
        <>
          {item.kind === 'write' ? (
            <>
              <p className="text-xl font-bold text-warm-800 phone:text-lg">
                {own(item.z)}
                {extra && <ExtraMark afterWords className="ml-2 align-middle" />}
              </p>
              <p className="mt-0.5 text-sm text-warm-700">
                Sætistala {item.z}. Skrifaðu rafeindaskipanina með eðalgasi.
              </p>
              {markedException && (
                <p className="text-xs font-semibold text-amber-700" data-exception-mark>
                  Undantekning
                </p>
              )}
            </>
          ) : (
            <>
              <p className="font-mono text-xl font-bold text-warm-800 phone:text-lg">
                <span className="whitespace-nowrap">
                  {item.kind === 'find' ? shortForm(item.z) : item.text}
                </span>
              </p>
              <p className="mt-0.5 text-sm text-warm-700">
                {item.kind === 'find'
                  ? 'Hvaða frumefni hefur þessa rafeindaskipan? Finndu reitinn.'
                  : 'Finndu eitt frumefni sem hefur gildisrafeindir með þessu mynstri.'}
              </p>
            </>
          )}
        </>
      }
      hint={hint ? HINTS[item.kind] : undefined}
      control={
        item.kind === 'write' ? (
          <div className="space-y-2">
            <OptionList
              label="Eðalgasið á undan"
              options={GASES.map((symbol) => ({
                id: symbol,
                label: <span className="font-mono">[{symbol}]</span>,
              }))}
              selected={gas}
              onSelect={(id) => {
                setGas(id);
                setInvalid(null);
              }}
              disabled={answered}
              centered
              className="grid-cols-5 gap-1.5"
              optionClassName="phone:px-0.5"
            />
            <label className="block text-sm font-semibold text-warm-700">
              Undirhvolfin á eftir eðalgasinu, t.d. 4s2 3d7
              <input
                ref={fieldRef}
                id="blokkir-input"
                type="text"
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setInvalid(null);
                }}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                disabled={answered}
                className="mt-1 w-full rounded-xl border-2 border-warm-300 bg-white px-3 py-2 font-mono text-lg text-warm-900 focus:border-kvenno-orange focus:outline-none disabled:bg-warm-50"
                onKeyDown={(event) => {
                  if (!isEnterPress(event)) return;
                  event.preventDefault();
                  check();
                }}
              />
            </label>
            {!answered && invalid && (
              <p role="alert" className="text-sm font-semibold text-amber-800">
                {invalid}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-center text-sm text-warm-700" aria-live="polite" data-picked>
              {picked === null ? (
                'Ýttu á reit í lotukerfinu.'
              ) : (
                <>
                  Valið frumefni:{' '}
                  <strong>
                    {elementAt(picked).name} ({elementAt(picked).symbol})
                  </strong>
                  , sætistala {picked}
                </>
              )}
            </p>
            {!answered && <TableSteps z={picked} onPick={setPicked} />}
          </div>
        )
      }
      table={
        <div ref={tableRef}>
          <ElementTable
            label={
              item.kind === 'write'
                ? `Lotukerfið. ${capitalName(elementAt(item.z))} er merkt, í ${elementAt(item.z).period}. lotu.`
                : 'Lotukerfið: veldu reit'
            }
            painted={(z) => path.has(z)}
            picked={picked}
            onPick={item.kind === 'write' || answered ? undefined : setPicked}
            asked={item.kind === 'write' ? item.z : null}
            answers={out && item.kind !== 'write' ? answers : []}
          />
        </div>
      }
      verdict={
        answered ? (
          <FeedbackPanel
            key={`${index}-${run.attempts}`}
            feedback={{ isCorrect: run.isRight, explanation: <Unbroken text={reason()} /> }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={retry}
          onNext={next}
          canCheck={canCheck}
          secondary={hint ? undefined : <HintButton onClick={() => setHint(true)} />}
        />
      }
    />
  );
}
