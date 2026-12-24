/**
 * Whether the drafts are live: shown to everyone, not only under `?drog`. Siggi's call on
 * 2026-11-12, and his ruling on 2026-12-24 for the site going into use in January 2027:
 * everything drafted stays on the site while the teachers read it, and what a teacher has
 * approved is still recorded where it always was, in the YAML (`approved`, `confirmed`, `draft`,
 * `hljod.yaml`) and on the teachers' review page. The site itself does not say what is a draft,
 * except under `?drog`.
 *
 * Set it to `false` once A1 is approved, and students see approved content only again.
 * The one thing it does not make live is a recording a teacher heard as wrong (`rangt`).
 */
export const DROG_BIRT = true;
