import { useId, useState } from 'react';

import { HAND_INS, LABS } from '../../data/labs';
import { byRule } from '../groups';
import type { Assessment, CriterionResult, ResultChapter } from '../types';
import { DRAFT_WORDS, MARK_LABELS, MARK_ORDER, markOf, type Mark } from '../words';
import { MarkChip } from './MarkChip';

/** Whose report it is: a student reads about their own, a teacher about somebody else's. */
export type Reader = 'student' | 'teacher';

/** The verdicts that leave the writer something to do. */
const TO_LOOK_AT: Mark[] = ['partly', 'missing', 'unmarked'];

const UNMARKED: Record<Reader, string> = {
  student: 'Ekki tókst að meta þetta atriði. Lestu kaflann yfir með það í huga.',
  teacher: 'Ekki tókst að meta þetta atriði.',
};

/** The worksheet's own list for a criterion, which the printed checklist shows as well. */
function worksheetList(labId: string, criterionId: string): string[] | undefined {
  const lab = LABS.find((entry) => entry.id === labId);
  for (const chapter of lab?.chapters ?? []) {
    const item = chapter.items.find((entry) => entry.id === criterionId);
    if (item) return item.reference;
  }
  return undefined;
}

/** What only a teacher is sent about one criterion. */
function TeacherNotes({ criterion }: { criterion: CriterionResult }) {
  const { teacher } = criterion;
  if (!criterion.feedbackOnly && !teacher?.claimed && !teacher?.withheldComment) return null;
  return (
    <div className="space-y-1.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
      {criterion.feedbackOnly && <p>Aðeins til endurgjafar: ekki talið í fyrirgjöf.</p>}
      {teacher?.claimed && (
        <p>
          {teacher.quoteNotFound
            ? `Tólið mat þetta „${MARK_LABELS[teacher.claimed]}“ með tilvitnun sem fannst ekki í skýrslunni:`
            : `Tólið mat þetta „${MARK_LABELS[teacher.claimed]}“ án tilvitnunar í skýrsluna.`}
        </p>
      )}
      {teacher?.quoteNotFound && (
        <blockquote className="border-l-4 border-blue-300 pl-3 italic">
          {teacher.quoteNotFound}
        </blockquote>
      )}
      {teacher?.withheldComment && (
        <>
          <p>
            {teacher.claimed
              ? 'Setning tólsins, sem nemandinn fær ekki:'
              : 'Setning sem nemandinn fær ekki, því hún nefnir tölu eða jöfnu úr viðmiðum kennara:'}
          </p>
          <blockquote className="border-l-4 border-blue-300 pl-3">
            {teacher.withheldComment}
          </blockquote>
        </>
      )}
    </div>
  );
}

function Criterion({
  criterion,
  labId,
  reader,
  details,
}: {
  criterion: CriterionResult;
  labId: string;
  reader: Reader;
  details: boolean;
}) {
  const mark = markOf(criterion);
  const worksheet = worksheetList(labId, criterion.id);
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:gap-4">
      <div className="sm:w-36 sm:shrink-0">
        <MarkChip mark={mark} />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="font-medium text-warm-900">{criterion.text}</p>
        {criterion.note && <p className="text-sm text-warm-600">{criterion.note}</p>}
        {worksheet && (
          <p className="text-sm text-warm-600">Á vinnuseðlinum: {worksheet.join(', ')}.</p>
        )}
        {criterion.quote && (
          <figure className="border-l-4 border-warm-300 pl-3">
            <figcaption className="text-sm text-warm-600">
              {reader === 'student' ? 'Úr skýrslunni þinni:' : 'Úr skýrslunni:'}
            </figcaption>
            <blockquote className="italic text-warm-800">{criterion.quote}</blockquote>
          </figure>
        )}
        {criterion.comment && <p className="text-warm-800">{criterion.comment}</p>}
        {mark === 'unmarked' && <p className="text-sm text-warm-700">{UNMARKED[reader]}</p>}
        {criterion.draft && (
          <p className="text-sm text-warm-600">Í drögunum: {DRAFT_WORDS[criterion.draft]}.</p>
        )}
        {details && <TeacherNotes criterion={criterion} />}
      </div>
    </li>
  );
}

function Chapter({
  chapter,
  labId,
  reader,
  details,
  onlyToLookAt,
}: {
  chapter: ResultChapter;
  labId: string;
  reader: Reader;
  details: boolean;
  onlyToLookAt: boolean;
}) {
  const headingId = useId();
  const shown = onlyToLookAt
    ? chapter.criteria.filter((criterion) => TO_LOOK_AT.includes(markOf(criterion)))
    : chapter.criteria;
  const row = (criterion: CriterionResult) => (
    <Criterion
      key={criterion.id}
      criterion={criterion}
      labId={labId}
      reader={reader}
      details={details}
    />
  );

  return (
    <section aria-labelledby={headingId} className="border-t border-warm-200 pt-5">
      <h3 id={headingId} className="font-heading text-xl font-bold text-warm-900">
        {chapter.title}
      </h3>
      {shown.length === 0 ? (
        <p className="py-3 text-warm-600">Ekkert sem þarf að skoða betur í þessum kafla.</p>
      ) : (
        <ul className="divide-y divide-warm-100">
          {byRule(shown).map((group) =>
            group.rule ? (
              <li key={group.rule.id} className="py-3">
                <p className="font-semibold text-warm-900">{group.rule.text}</p>
                {group.rule.note && <p className="text-sm text-warm-600">{group.rule.note}</p>}
                <ul className="mt-1 divide-y divide-warm-100 border-l-2 border-warm-200 pl-4">
                  {group.items.map(row)}
                </ul>
              </li>
            ) : (
              group.items.map(row)
            )
          )}
        </ul>
      )}
    </section>
  );
}

/** How many criteria got each verdict. */
export function tally(assessment: Assessment): Record<Mark, number> {
  const counts: Record<Mark, number> = { met: 0, partly: 0, missing: 0, unmarked: 0, teacher: 0 };
  for (const chapter of assessment.chapters) {
    for (const criterion of chapter.criteria) counts[markOf(criterion)] += 1;
  }
  return counts;
}

/**
 * One review, criterion by criterion: the verdict, the passage of the report it rests on and one
 * sentence. With `details` it also shows what only a teacher is sent about a criterion.
 */
export function Result({
  assessment,
  reader,
  details = false,
}: {
  assessment: Assessment;
  reader: Reader;
  details?: boolean;
}) {
  const [onlyToLookAt, setOnlyToLookAt] = useState(false);
  const counts = tally(assessment);
  const drafts = assessment.drafts
    .map((id) => HAND_INS.find((handIn) => handIn.id === id)?.title)
    .filter((title): title is string => title !== undefined);
  const toLookAt = TO_LOOK_AT.reduce((sum, mark) => sum + counts[mark], 0);

  return (
    <div className="space-y-5">
      <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Samantekt">
        {MARK_ORDER.filter((mark) => counts[mark] > 0).map((mark) => (
          <li key={mark} className="flex items-center gap-1.5 text-warm-800">
            <MarkChip mark={mark} />
            <span className="font-semibold">{counts[mark]}</span>
          </li>
        ))}
      </ul>

      {drafts.length > 0 && (
        <p className="text-warm-700">Borið saman við: {drafts.join(' og ')}.</p>
      )}

      {toLookAt > 0 && (
        <label className="flex w-fit cursor-pointer items-center gap-2 text-warm-800">
          <input
            type="checkbox"
            className="h-4 w-4 accent-kvenno-orange"
            checked={onlyToLookAt}
            onChange={(event) => setOnlyToLookAt(event.target.checked)}
          />
          Sýna aðeins það sem þarf að skoða betur
        </label>
      )}

      {assessment.chapters.map((chapter) => (
        <Chapter
          key={chapter.id}
          chapter={chapter}
          labId={assessment.lab.id}
          reader={reader}
          details={details}
          onlyToLookAt={onlyToLookAt}
        />
      ))}
    </div>
  );
}
