/**
 * Who is a teacher, decided on the server.
 *
 * A teacher's answer carries what a student's must not: the suggested levels and the reference
 * the criteria are judged by. Until December 2026 the role was decided in the browser alone, from
 * a list compiled into the app.
 */

import type { VerifiedUser } from '../lib/auth.js';

/**
 * The teachers named in `LAB_REPORTS_TEACHERS` (`server/.env`): sign-in names such as
 * `nafn@kvenno.is`, or the object ids of their accounts, separated by commas or spaces.
 * An entry with an `@` is a sign-in name; any other is an object id.
 */
function teachers(): { names: Set<string>; ids: Set<string> } {
  const names = new Set<string>();
  const ids = new Set<string>();
  for (const entry of (process.env.LAB_REPORTS_TEACHERS ?? '').split(/[\s,;]+/)) {
    const value = entry.trim().toLowerCase();
    if (!value) continue;
    (value.includes('@') ? names : ids).add(value);
  }
  return { names, ids };
}

/**
 * Whether the signed-in user is a teacher. Anyone not on the list is a student, and so is
 * everyone while the list is empty: the server fails towards showing less.
 *
 * With no user at all the sign-in check was switched off for local work (`AUTH_DISABLED`, which
 * `requireLogin` ignores in production); `LAB_REPORTS_DEV_ROLE=teacher` then shows the teacher's answer.
 */
export function isTeacher(user: VerifiedUser | undefined): boolean {
  if (!user) {
    return process.env.NODE_ENV !== 'production' && process.env.LAB_REPORTS_DEV_ROLE === 'teacher';
  }
  const { names, ids } = teachers();
  if (user.oid && ids.has(user.oid.toLowerCase())) return true;
  return Boolean(user.preferredUsername && names.has(user.preferredUsername.toLowerCase()));
}
