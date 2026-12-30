import { useEffect, useRef } from 'react';

import { InfoBox, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  formatDecimal,
  isPhone,
  revealInline,
  revealOnDesktop,
  revealSpan,
  useArmedAfter,
  useIsWide,
} from '@shared/utils';

import { ATOMIC_MASSES } from '../data/elements';
import { PROBLEMS } from '../data/problems';
import { deriveEmpirical, type Row } from '../engine/empirical';

/**
 * Part 1 — the method, worked one column at a time on a real compound.
 *
 * The four columns are revealed in order rather than all at once, because the
 * step that matters is the last one and a student who sees the finished table
 * reads the answer instead of the method.
 *
 * Járn(III)oxíð is the worked example on purpose: its ratios come out 1 : 1,5,
 * which is exactly the case the February review recorded students getting wrong
 * — _"Students frequently round 1.5 to 2"_. Teaching the method on a compound
 * where every ratio is already whole would hide the only hard part.
 *
 * A teaching page of the platform's one interface (`docs/game-ux-standard.md`):
 * it opens with the `SectionBar`, `Áfram` opens the next column and `Byrja`
 * after the last one opens part 2. There is no step back: the line said about
 * each opened column stays under the table, so nothing has to be gone back
 * for. On a laptop the table is on the left and those lines, with the button
 * under them, on the right.
 *
 * Each column's line carries its arithmetic for this compound, so a student sees where the number
 * beside it comes from. On a phone only the newest line does.
 *
 * The heading stands over the table, under the sentence that says what was
 * measured. From the third column on a phone cannot show the whole page, and
 * what it shows then is the heading, the table, the lines and the button: the
 * step, with its start (`data-item-start`) on screen.
 */

interface Props {
  onComplete: () => void;
  onBack: () => void;
}

const WORKED_ID = 'jarnoxid';

const fmt = (n: number, dp: number) => formatDecimal(n, dp);

interface Column {
  key: 'percent' | 'moles' | 'ratio' | 'subscript';
  label: string;
  caption: string;
  /** The arithmetic behind the column, one line for each element it is done for. */
  worked: (rows: Row[]) => string[];
}

const COLUMNS: Column[] = [
  {
    key: 'percent',
    label: 'Massi',
    caption: 'Hugsaðu þér 100 g sýni. Þá er hvert prósent eitt gramm.',
    worked: () => [],
  },
  {
    key: 'moles',
    label: 'Mól',
    caption: 'Deildu massanum með mólmassa frumefnisins.',
    worked: (rows) =>
      rows.map(
        (r) =>
          `${r.element}: ${fmt(r.percent, 2)} g / ${fmt(ATOMIC_MASSES[r.element], 3)} g/mól = ${fmt(r.moles, 3)} mól`
      ),
  },
  {
    key: 'ratio',
    label: 'Hlutfall',
    caption: 'Deildu öllum mólfjöldunum með þeim minnsta. Minnsta talan verður 1.',
    worked: (rows) => {
      const least = Math.min(...rows.map((r) => r.moles));
      return rows
        .filter((r) => r.moles !== least)
        .map((r) => `${r.element}: ${fmt(r.moles, 3)} / ${fmt(least, 3)} = ${fmt(r.ratio, 2)}`);
    },
  },
  {
    key: 'subscript',
    label: 'Lágstafur',
    caption:
      'Margfaldaðu allar tölurnar með sömu tölu þannig að þær verði heilar. Það eru lágstafirnir, litlu tölurnar fyrir aftan táknin í formúlunni.',
    worked: () => [],
  },
];

/**
 * The element column, pinned while the table scrolls sideways on a phone. The
 * inset shadow is its right-hand edge, which is what shows that the table
 * continues under it. From `sm` up the table fits and the column is ordinary.
 */
const PINNED =
  'sticky left-0 z-10 shadow-[inset_-1px_0_0_var(--color-warm-200)] sm:static sm:shadow-none';

/** Table rows one step shorter on a phone, as a portrait and as on its side. */
const ROW = 'phone:py-2';

/** The one orange button a teaching page ends in. */
const ORANGE =
  'w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 text-lg font-bold text-white transition-colors hover:bg-kvenno-orange-700';

export function SkiljaScreen({ onComplete, onBack }: Props) {
  const [shown, setShown] = useKept('SkiljaScreen.shown', 1);
  const problem = PROBLEMS.find((p) => p.id === WORKED_ID)!;
  const derived = deriveEmpirical(
    Object.fromEntries(problem.percentages.map((p) => [p.element, p.percent]))
  );

  // `Áfram` adds a column to the table above the button. On a phone the
  // table is wider than the screen from the third column on, so it scrolls
  // sideways to the column just added, at any width, as it always has. On a
  // phone the page then shows the new step whole — the heading, the table,
  // the lines about its columns, any note under them — down to the button, or
  // from the table, or from the newest line, when that is all that fits
  // (design §3: a pager keeps its Næsta at the foot of what it opened). A
  // desktop window keeps what the game's own helper did there: the table
  // brought into view when it is not.
  //
  // Focus moves to the caption, which says what the new column is; the next
  // Tab reaches the button again.
  const wide = useIsWide();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLLIElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const shownBefore = useRef(shown);
  useEffect(() => {
    if (shown === shownBefore.current) return;
    shownBefore.current = shown;
    if (isPhone()) {
      revealSpan(buttonsRef.current, [headingRef.current, tableRef.current, captionRef.current]);
    } else revealOnDesktop(tableRef.current);
    revealInline(tableRef.current?.querySelector('thead th:last-child'), {
      inline: 'end',
      anyWidth: true,
    });
    focusTarget(captionRef.current);
  }, [shown]);
  // A double tap on `Áfram` must not skip the column it has just opened, nor
  // press `Byrja`, which takes its place after the last one.
  const armed = useArmedAfter(400, shown);

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <SectionBar
        title="1. Frá massa að formúlu"
        onBack={onBack}
        position={{ current: shown, total: COLUMNS.length }}
      />

      <div
        className={`rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3 ${
          wide ? 'grid grid-cols-2 items-start gap-x-6' : ''
        }`}
      >
        <div className="min-w-0">
          <p className="mb-4 text-warm-700 phone:mb-3">
            Reynsluformúla sýnir hlutfall atómanna í efni með lægstu heilu tölum. Hér er hún fundin
            fyrir ryð. Mæling sýnir að af massa þess eru{' '}
            {problem.percentages.map((p, i) => (
              <span key={p.element}>
                {i > 0 && ' og '}
                <span className="whitespace-nowrap">{`${fmt(p.percent, 2)} % ${p.element}`}</span>
              </span>
            ))}
            .
          </p>

          <h2
            ref={headingRef}
            data-item-start
            className="mb-3 text-lg font-bold text-warm-800 phone:mb-2 phone:text-base"
          >
            Frá massa að formúlu
          </h2>

          {/* Five columns do not fit a phone, and there is no narrower way to
            write them, so the table scrolls sideways inside its box. The
            element column stays pinned on the left below `sm`, so the numbers
            scrolled into view never lose the element they belong to. */}
          <div
            ref={tableRef}
            className={`overflow-x-auto rounded-lg border border-warm-200 phone:mb-3 ${
              wide ? '' : 'mb-4'
            }`}
          >
            <table className="w-full text-sm">
              <thead className="bg-warm-50 text-warm-700">
                <tr>
                  <th className={`${PINNED} bg-warm-50 px-2 py-3 text-left sm:p-3 ${ROW}`}>
                    Frumefni
                  </th>
                  {COLUMNS.slice(0, shown).map((c) => (
                    <th key={c.key} className={`px-1.5 py-3 text-right sm:p-3 ${ROW}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {derived.rows.map((r) => (
                  <tr key={r.element} className="border-t border-warm-100">
                    <td
                      className={`${PINNED} bg-white px-2 py-3 font-mono font-semibold text-warm-800 sm:p-3 ${ROW}`}
                    >
                      {r.element}
                    </td>
                    {shown >= 1 && (
                      <td
                        className={`whitespace-nowrap px-1.5 py-3 text-right font-mono sm:p-3 ${ROW}`}
                      >
                        {fmt(r.percent, 2)} g
                      </td>
                    )}
                    {shown >= 2 && (
                      <td className={`px-1.5 py-3 text-right font-mono sm:p-3 ${ROW}`}>
                        {fmt(r.moles, 3)}
                      </td>
                    )}
                    {shown >= 3 && (
                      <td
                        className={`whitespace-nowrap px-1.5 py-3 text-right font-mono sm:p-3 ${ROW}`}
                      >
                        {fmt(r.ratio, 2)}
                      </td>
                    )}
                    {shown >= 4 && (
                      <td
                        className={`px-1.5 py-3 text-right font-mono font-bold text-orange-700 sm:p-3 ${ROW}`}
                      >
                        {r.subscript}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0">
          {/* What was said about each column stays, the newest last. */}
          <ol className="mb-6 space-y-2 text-sm text-warm-600 phone:mb-3">
            {COLUMNS.slice(0, shown).map((c, i) => (
              <li
                key={c.key}
                ref={i === shown - 1 ? captionRef : undefined}
                aria-current={i === shown - 1 ? 'step' : undefined}
                className={i === shown - 1 ? 'text-warm-800' : undefined}
              >
                <strong>{c.label}:</strong> {c.caption}
                {c.worked(derived.rows).map((line) => (
                  <span
                    key={line}
                    data-worked
                    className={`mt-0.5 block font-mono text-xs ${i < shown - 1 ? 'phone:hidden' : ''}`}
                  >
                    {line}
                  </span>
                ))}
              </li>
            ))}
          </ol>

          {shown === 3 && (
            <InfoBox kind="watch" className="mb-6 phone:mb-3">
              <p>
                Hlutfallið fyrir O er <strong>1,50</strong>, mitt á milli 1 og 2. Þá má ekki
                námunda: <strong>margfaldaðu allar tölurnar með 2</strong>. Aðeins tala sem er mjög
                nálægt heilli tölu, eins og 1,99, er námunduð.
              </p>
            </InfoBox>
          )}

          {shown === 4 && (
            <InfoBox className="mb-6 phone:mb-3">
              <p>
                {derived.rows.map((r, i) => (
                  <span key={r.element}>
                    {i > 0 && ' og '}
                    <span className="whitespace-nowrap">
                      {fmt(r.ratio, 2)} × {derived.multiplier} = {r.subscript}
                    </span>
                  </span>
                ))}
                . Reynsluformúlan er{' '}
                <strong className="font-mono text-base">{derived.formula}</strong>: tvö járnatóm á
                móti hverjum þremur súrefnisatómum.
              </p>
              <p className="mt-2">
                Talan sem er margfaldað með fer eftir hlutfallinu:{' '}
                <span className="whitespace-nowrap">1,50 × 2 = 3</span>,{' '}
                <span className="whitespace-nowrap">1,33 × 3 ≈ 4</span> og{' '}
                <span className="whitespace-nowrap">1,25 × 4 = 5</span>.
              </p>
              <p className="mt-2">Ef 1,50 væri námundað í 2 fengist FeO₂, sem er röng formúla.</p>
            </InfoBox>
          )}

          <div ref={buttonsRef}>
            {/* Two elements, not one relabelled: `Byrja` is a new button under
              the finger, and the guard drops a second tap on it. */}
            {shown < COLUMNS.length ? (
              <button
                key="next"
                type="button"
                onClick={armed(() => setShown(shown + 1))}
                className={ORANGE}
              >
                Áfram
              </button>
            ) : (
              <button key="onward" type="button" onClick={armed(onComplete)} className={ORANGE}>
                Byrja
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
