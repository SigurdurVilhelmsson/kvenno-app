import type { Assessment, RowSuggestion } from '../types';
import { MARK_LABELS } from '../words';

const COUNTED = ['met', 'partly', 'missing', 'unmarked'] as const;

function level(row: RowSuggestion, index: number): string {
  const { title, points } = row.levels[index];
  return `${title} (${points} stig)`;
}

/** The level the counts suggest for a row, in words. */
export function suggestionOf(row: RowSuggestion): string {
  if (row.suggested === null) {
    return row.reason === 'no-draft' ? 'Engin tillaga: drögin fylgdu ekki með.' : 'Engin tillaga.';
  }
  const suggested = level(row, row.suggested);
  return row.atMost === undefined
    ? suggested
    : `${suggested}. Allt að ${level(row, row.atMost)} ef atriðin sem ekki tókst að meta standast.`;
}

function fell(counted: RowSuggestion['counted']): string {
  return COUNTED.filter((verdict) => counted[verdict] > 0)
    .map((verdict) => `${MARK_LABELS[verdict]}: ${counted[verdict]}`)
    .join(' · ');
}

/** How the criteria a row rests on fell, in words. */
export function basisOf(row: RowSuggestion): string {
  const all = row.criteria.length;
  if (row.metInDraft === undefined) return `Af ${all}: ${fell(row.counted)}`;
  const toFix = all - row.metInDraft;
  const inDraft = `Komið í drögunum: ${row.metInDraft} af ${all}.`;
  return toFix === 0
    ? `${inDraft} Ekkert þurfti að laga.`
    : `${inDraft} Þurfti að laga: ${toFix} (${fell(row.counted)}).`;
}

/**
 * What a teacher is sent beside the criteria: a suggested level for each row of the marking sheet
 * that is set at this hand-in, and the lab's reference. The teacher sets the level.
 */
export function TeacherPanel({ assessment }: { assessment: Assessment }) {
  const rows = assessment.rows ?? [];
  const reference = assessment.reference ?? [];
  return (
    <div className="space-y-5 rounded-lg border border-blue-200 bg-blue-50 p-4 sm:p-5">
      {rows.length > 0 && (
        <section aria-labelledby="tillaga-ad-fyrirgjof">
          <h3 id="tillaga-ad-fyrirgjof" className="font-heading text-xl font-bold text-warm-900">
            Tillaga að fyrirgjöf
          </h3>
          <p className="mt-1 text-warm-700">
            Tólið telur atriðin sem hver liður matsblaðsins byggist á og stingur upp á þrepi. Þú
            ákveður þrepið.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-warm-900">
              <thead>
                <tr className="border-b border-blue-200 text-sm text-warm-700">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Liður
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Tillaga
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Atriðin
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-blue-100 align-top">
                    <th scope="row" className="py-2 pr-4 font-medium">
                      {row.title}
                    </th>
                    <td className="py-2 pr-4">{suggestionOf(row)}</td>
                    <td className="py-2 text-sm text-warm-700">{basisOf(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {reference.length > 0 && (
        <section aria-labelledby="vidmid-kennara">
          <h3 id="vidmid-kennara" className="font-heading text-xl font-bold text-warm-900">
            Viðmið kennara
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-warm-800">
            {reference.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
