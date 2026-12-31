/**
 * Whose names the server takes out of a report before Claude reads it.
 *
 * The student types them, and the server looks for them in every case form. Where it notices
 * something else that points to a person, or cannot find a name it was given, it sends nothing on
 * and answers with a `Check`; the page asks about each thing and sends the report again with the
 * answers. Nothing typed here is kept once the page is closed.
 */

/** One thing the server noticed in the report that may point to a person. */
export interface Found {
  kind: 'kennitala' | 'email' | 'phone' | 'name';
  text: string;
  /** The words around it, to show where it stands. */
  around: string;
}

/** What has to be looked at before a report is sent on. */
export interface Check {
  found: Found[];
  /** Names that were typed and are not in the report. */
  absent: string[];
}

/** The form's `names` field, as `server/src/lab-reports/names-form.ts` reads it. */
export interface Names {
  author: string;
  partners: string[];
  /** Noticed in an earlier try, and to be hidden too. */
  hide: string[];
  /** Noticed in an earlier try, and no name: it may stand. */
  fine: string[];
  /** Typed above, and known not to be in the report. */
  absent: string[];
}

export type Answer = 'hide' | 'fine';

export const KIND_LABELS: Record<Found['kind'], string> = {
  name: 'Nafn',
  kennitala: 'Kennitala',
  email: 'Netfang',
  phone: 'Símanúmer',
};

/** The names in the partners' field, which are apart by a comma, a new line or „og“. */
export function partnersIn(typed: string): string[] {
  return typed
    .split(/[,;\n]|\sog\s/)
    .map((name) => name.trim())
    .filter((name) => name !== '');
}

/** The names again, with what the reader said about a check added to what they said before. */
export function answered(names: Names, check: Check, answers: Answer[]): Names {
  const said = (answer: Answer) =>
    check.found.filter((_, index) => (answers[index] ?? 'hide') === answer).map((one) => one.text);
  return {
    ...names,
    hide: [...names.hide, ...said('hide')],
    fine: [...names.fine, ...said('fine')],
    absent: [...names.absent, ...check.absent],
  };
}

function isFound(value: unknown): value is Found {
  if (typeof value !== 'object' || value === null) return false;
  const { kind, text, around } = value as Record<string, unknown>;
  return (
    typeof kind === 'string' &&
    Object.hasOwn(KIND_LABELS, kind) &&
    typeof text === 'string' &&
    typeof around === 'string'
  );
}

/** The `check` of a refusal, or nothing where the answer holds none that can be asked about. */
export function readCheck(value: unknown): Check | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { found, absent } = value as Record<string, unknown>;
  if (!Array.isArray(found) || !found.every(isFound)) return undefined;
  if (!Array.isArray(absent) || !absent.every((name) => typeof name === 'string')) return undefined;
  return found.length + absent.length > 0 ? { found, absent } : undefined;
}
