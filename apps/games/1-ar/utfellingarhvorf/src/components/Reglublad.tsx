import { useLayoutEffect, useRef, type ReactNode } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  PracticeFrame,
  usePracticeRun,
  type PracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { focusTarget, useArmedAfter, useIsWide } from '@shared/utils';

import {
  FAMILIES,
  SHEET,
  WORD,
  bookSaysMore,
  judge,
  missLine,
  ruleSentence,
  type Family,
  type Judgement,
} from '../data/reglublad';
import { MERCURY_ION } from './Leysnireglur';

/**
 * Reglublaðið: the opening of part 1. The student writes the solubility
 * rules from the salts the pouring bench showed, and the sheet is then set
 * beside the book's table (`../data/reglublad.ts` says where the salts and the
 * accepted rules come from).
 *
 * Each rule is the standard's control that stays live
 * (`docs/game-ux-standard.md`): a word and the exceptions to it, changed until
 * the rule accounts for every salt in the two lists. A miss is a `Rangt` that
 * says how many salts of which list the rule gets wrong, naming none, and it
 * goes when the rule is changed. The row keeps `Athuga` and has no
 * `Reyna aftur`, and nothing is counted: only the right rule is ever committed,
 * so part 1 still ends `Lokið`.
 */

interface PageProps {
  /** Part 1's bar at a page of it: `SkiljaScreen` holds the one bar of its three sections. */
  bar: (page: number) => ReactNode;
  /** This part's first page among part 1's pages. */
  first: number;
}

const WORDS = [
  { id: 'soluble', word: WORD.soluble, means: 'leysast upp í vatni' },
  { id: 'insoluble', word: WORD.insoluble, means: 'mynda botnfall' },
] as const;

const WORD_OPTIONS = WORDS.map(({ id, word, means }) => ({
  id,
  label: (
    <>
      {word}
      <span className="block text-xs font-normal text-warm-600">{means}</span>
    </>
  ),
}));

const TONE = {
  dissolved: { box: 'border-sky-200 bg-sky-50', title: 'text-sky-900' },
  solid: { box: 'border-amber-200 bg-amber-50', title: 'text-amber-900' },
} as const;

/** One of the two lists of salts: what dissolved, and what fell out. */
function SaltList({
  title,
  salts,
  tone,
}: {
  title: string;
  salts: string[];
  tone: 'dissolved' | 'solid';
}) {
  return (
    <div className={`rounded-lg border p-2 ${TONE[tone].box}`}>
      {salts.length > 0 ? (
        <>
          <p className={`text-xs font-semibold ${TONE[tone].title}`}>{title}</p>
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-sm text-warm-900">
            {salts.map((formula) => (
              <li key={formula} className="whitespace-nowrap">
                {formula}
              </li>
            ))}
          </ul>
        </>
      ) : (
        // An empty list is one line, so a family with nothing in it is no taller.
        <p className="text-xs">
          <span className={`font-semibold ${TONE[tone].title}`}>{title}:</span>{' '}
          <span className="text-sm text-warm-700">ekkert salt.</span>
        </p>
      )}
    </div>
  );
}

const CHIP = {
  base: 'min-h-11 min-w-0 whitespace-nowrap rounded-lg border-2 px-0.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed phone:px-0 phone:text-[13px]',
  chosen: 'border-kvenno-orange bg-orange-50 text-warm-900',
  other: 'border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60',
};

/** One rule: the family's salts, the rule being built, the verdict and the action row. */
function RuleItem({
  family,
  opening,
  run,
  onNext,
}: {
  family: Family;
  /** The first rule of the sheet also says where the salts come from. */
  opening: boolean;
  run: PracticeRun;
  onNext: () => void;
}) {
  const [soluble, setSoluble] = useKept<boolean | null>('RuleItem.soluble', null);
  const [exceptions, setExceptions] = useKept<string[]>('RuleItem.exceptions', []);
  // What `Athuga` said of a rule that is not right. It describes that rule
  // only, so it goes as soon as the rule is changed.
  const [miss, setMiss] = useKept<Exclude<Judgement, { kind: 'right' }> | null>(
    'RuleItem.miss',
    null
  );
  // Only the right rule is committed, so a verdict on the run is `Rétt!`.
  const solved = run.answered;

  // A miss goes with the rule it judged. Focus was on it, and a tap does not
  // move focus in every browser, so where the verdict took focus with it,
  // focus goes to the rule being written and not to <body>.
  const ruleRef = useRef<HTMLDivElement>(null);
  const missShown = useRef(false);
  useLayoutEffect(() => {
    const gone = missShown.current && miss === null && !solved;
    missShown.current = miss !== null;
    if (!gone) return;
    const active = document.activeElement;
    if (!active || active === document.body) focusTarget(ruleRef.current);
  }, [miss, solved]);

  const pickWord = (id: string) => {
    if (solved) return;
    setMiss(null);
    setSoluble(id === 'soluble');
  };
  const toggle = (formula: string) => {
    if (solved) return;
    setMiss(null);
    setExceptions((now) =>
      now.includes(formula) ? now.filter((f) => f !== formula) : [...now, formula]
    );
  };
  const check = () => {
    if (soluble === null) return;
    const verdict = judge(family, { soluble, exceptions });
    if (verdict.kind === 'right') run.check(true);
    else setMiss(verdict);
  };
  // The next rule starts empty. The item is not remounted for it: the frame
  // has to see the family change to bring the new one up and move focus to it.
  const next = () => {
    setSoluble(null);
    setExceptions([]);
    setMiss(null);
    onNext();
  };

  const dissolved = family.seen.filter((s) => s.dissolved).map((s) => s.salt.formula);
  const solid = family.seen.filter((s) => !s.dissolved).map((s) => s.salt.formula);

  return (
    <PracticeFrame
      itemKey={family.rule.id}
      answered={solved || miss !== null}
      prompt={
        <>
          <h2 className="text-lg font-bold text-warm-800 phone:text-base">Reglublaðið</h2>
          <p className="mt-1 text-sm text-warm-700">
            {opening
              ? 'Söltin úr glösunum í Kanna, flokkuð eftir jónum. Skrifaðu regluna sem þau fylgja, með sem fæstum undantekningum.'
              : 'Skrifaðu regluna sem þessi sölt fylgja, með sem fæstum undantekningum.'}
          </p>
          <h3 className="mt-3 font-semibold text-warm-900 phone:mt-2">{family.name}</h3>
          <div className="mt-2 grid gap-2 phone:mt-1.5 phone:gap-1.5">
            <SaltList title="Leystust upp í vatni" salts={dissolved} tone="dissolved" />
            <SaltList title="Mynduðu botnfall" salts={solid} tone="solid" />
          </div>
        </>
      }
      control={
        <div
          ref={ruleRef}
          role="group"
          aria-label="Reglan þín"
          className="space-y-3 outline-none phone:space-y-2"
        >
          {/* Once the rule is right a phone keeps only the sentence, so the
              verdict and the way on are on screen with the salts. */}
          <div className={`space-y-3 phone:space-y-2 ${solved ? 'phone:hidden' : ''}`}>
            <div>
              <p className="mb-1 text-sm font-semibold text-warm-700">{family.subject} eru</p>
              <OptionList
                options={WORD_OPTIONS}
                label={`${family.subject} eru`}
                selected={soluble === null ? null : soluble ? 'soluble' : 'insoluble'}
                onSelect={pickWord}
                disabled={solved}
                className="grid-cols-2"
                optionClassName="phone:py-1"
              />
            </div>
            <div>
              <p id={`undantekningar-${family.rule.id}`} className="mb-1 text-sm text-warm-700">
                <span className="font-semibold">nema með</span> (engri, einni eða fleiri)
              </p>
              <div
                role="group"
                aria-labelledby={`undantekningar-${family.rule.id}`}
                className="grid grid-cols-5 gap-1.5 sm:grid-cols-6"
              >
                {family.partners.map((partner) => {
                  const chosen = exceptions.includes(partner.formula);
                  return (
                    <button
                      key={partner.formula}
                      type="button"
                      role="checkbox"
                      aria-checked={chosen}
                      title={partner.name}
                      disabled={solved}
                      onClick={() => toggle(partner.formula)}
                      className={`${CHIP.base} ${chosen ? CHIP.chosen : CHIP.other}`}
                    >
                      {partner.formula}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {/* On a phone the controls above read as the sentence, so it is shown
              written out only once it is right and they have gone. A screen
              reader hears it at every change either way. The box takes its
              place in one step: with reduced motion the site gives every
              element a transition of 0,01 ms, which would hold the hidden
              state's margin and border for one frame, and the frame measures
              the box in that frame to bring the way on onto the screen. */}
          <div
            className={`rounded-lg border-2 border-warm-200 bg-warm-50 p-3 transition-none phone:p-2 ${
              solved ? '' : 'phone:sr-only'
            }`}
          >
            <p className="text-xs font-semibold text-warm-600">Reglan þín</p>
            <p aria-live="polite" className="mt-0.5 font-semibold text-warm-900">
              {ruleSentence(family, { soluble, exceptions })}
            </p>
          </div>
        </div>
      }
      verdict={
        solved ? (
          <FeedbackPanel
            key="right"
            feedback={{
              isCorrect: true,
              explanation: `Reglan þín passar við öll ${family.seen.length} söltin í listunum tveimur.`,
            }}
            config={{ showExplanation: true }}
          />
        ) : miss ? (
          <FeedbackPanel
            key="miss"
            feedback={{ isCorrect: false, explanation: missLine(miss) }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        // A miss is not committed: `Athuga` stays, over a rule that can still
        // be changed. The right rule is, and the row then says `Næsta`. The
        // book's table follows the last rule, not a result, so the row is
        // never told that an item is the last.
        <PracticeActions
          run={{ ...run, isLast: false }}
          onCheck={check}
          onRetry={() => {}}
          onNext={next}
          canCheck={soluble !== null}
        />
      }
    />
  );
}

/** The rules of the sheet, one at a time. `onDone` is called after the last. */
export function Reglublad({ bar, first, onDone }: PageProps & { onDone: () => void }) {
  const run = usePracticeRun(SHEET.length);
  const { index } = run;
  const family = SHEET[index];
  const wide = useIsWide();

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      {bar(first + index)}
      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <RuleItem
          family={family}
          opening={index === 0}
          run={run}
          // The book's table follows the last rule.
          onNext={run.isLast ? onDone : run.next}
        />
      </div>
    </div>
  );
}

/** A family's salts that dissolved, or that did not, as the lists on its item show them. */
const formulas = (family: Family, dissolved: boolean) =>
  family.seen
    .filter((seen) => seen.dissolved === dissolved)
    .map((seen) => seen.salt.formula)
    .join(', ');

/**
 * The sheet beside the book's table, row for row in the book's order. A
 * teaching page: nothing to answer, and `Áfram` opens the three equations.
 *
 * The student's side needs no state: a rule is committed only when it is the
 * one rule the sheet takes, so what they wrote is `ruleSentence` of that rule.
 */
export function ReglubladTafla({ bar, first, onNext }: PageProps & { onNext: () => void }) {
  // The second tap of a double tap on the last `Næsta` must not pass this page unread.
  const armed = useArmedAfter(400);

  return (
    <div className="mx-auto max-w-4xl">
      {bar(first)}
      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <h2 className="mb-2 text-lg font-bold text-warm-800 phone:text-base">
          Reglublaðið þitt og tafla kennslubókarinnar
        </h2>
        <p className="mb-4 text-warm-700 phone:mb-3 phone:text-sm">
          Reglurnar þínar eru þær sömu og í kennslubókinni. Hún byggist á fleiri söltum en þú sást í
          Kanna, svo hún nefnir fleiri jónir og fleiri undantekningar.
        </p>

        <ul className="space-y-3 phone:space-y-2">
          {FAMILIES.map((family) => (
            <li
              key={family.rule.id}
              className="grid gap-2 rounded-lg border border-warm-200 p-3 sm:grid-cols-2 sm:gap-4 phone:p-2"
            >
              <div className="min-w-0">
                {family.answer ? (
                  <>
                    <p className="text-xs font-semibold text-warm-600">Þú skrifaðir</p>
                    <p className="mt-0.5 font-semibold text-warm-900">
                      {ruleSentence(family, family.answer)}
                    </p>
                  </>
                ) : (
                  // As many salts each way: either rule would do, so the sheet
                  // asked for none. The salts say why.
                  <>
                    <p className="text-xs font-semibold text-warm-600">Sést ekki af glösunum</p>
                    <p className="mt-0.5 text-sm text-warm-700">
                      Leystust upp: {formulas(family, true)}. Mynduðu botnfall:{' '}
                      {formulas(family, false)}. Glösin skiptast jafnt, svo af þeim sést ekki hvort
                      er reglan og hvort undantekning.
                    </p>
                  </>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-warm-600">
                  Kennslubókin
                  {family.answer && (
                    <span className="font-normal">
                      {' '}
                      · {bookSaysMore(family) ? 'nær lengra en glösin' : 'sama reglan'}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-sm">
                  <span className={family.rule.soluble ? 'text-sky-800' : 'text-amber-800'}>
                    {family.rule.text}
                  </span>{' '}
                  <span className="text-warm-600">{family.rule.exceptionText}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-warm-600">{MERCURY_ION}</p>

        <div className="mt-6 border-t border-warm-200 pt-4 phone:mt-4 phone:pt-3">
          <div className="flex">
            <ActionButton onClick={armed(onNext)}>Áfram</ActionButton>
          </div>
        </div>
      </div>
    </div>
  );
}
