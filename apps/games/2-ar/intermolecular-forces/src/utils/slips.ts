/**
 * What a first wrong verdict says in parts 1 and 2 (docs/game-ux-standard.md): what is
 * wrong with the answer given, never the answer. The answer is printed only after a second
 * wrong try.
 */

export type ForceId = 'london' | 'dipole' | 'hydrogen';

/** The three forces as they read inside a sentence. London is a name and keeps its capital. */
const FORCE_IN_SENTENCE: Record<ForceId, string> = {
  london: 'London-dreifikraftar',
  dipole: 'tvískauts-tvískauts kraftar',
  hydrogen: 'vetnistengi',
};

/**
 * The rule a wrongly ticked force breaks. London forces act between all molecules, so a tick
 * on them is never wrong and has no line here.
 */
const BROKEN_RULE: Record<Exclude<ForceId, 'london'>, string> = {
  dipole:
    'Tvískauts-tvískauts kraftar krefjast skautaðrar sameindar. Skautuð tengi gera sameind skautaða nema lögun hennar jafni þau út.',
  hydrogen: 'Vetnistengi krefjast H sem er bundið beint við N, O eða F.',
};

/**
 * A first wrong try at "which forces act here": the rule each wrong tick breaks, and that
 * something is missing where it is. Neither names a missing force, and the missing ones are
 * not counted: with three forces to choose from, a count of them is the answer.
 */
export function forceSlipLines(correct: readonly ForceId[], ticked: ReadonlySet<string>): string[] {
  const rules = (['dipole', 'hydrogen'] as const)
    .filter((id) => ticked.has(id) && !correct.includes(id))
    .map((id) => BROKEN_RULE[id]);
  const missing = correct.some((id) => !ticked.has(id));
  if (!missing) return rules;
  return [
    ...rules,
    rules.length === 0
      ? 'Það sem þú valdir er rétt, en eitthvað vantar í svarið.'
      : 'Eitthvað vantar líka í svarið.',
  ];
}

/** "London-dreifikraftar, tvískauts-tvískauts kraftar og vetnistengi", for `Rétt svar: …`. */
export function listForces(ids: readonly ForceId[]): string {
  const names = ids.map((id) => FORCE_IN_SENTENCE[id]);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}`;
}

const PLACES: Record<number, string> = {
  0: 'Ekkert efni er á réttum stað',
  1: 'Eitt efni er á réttum stað',
  2: 'Tvö efni eru á réttum stað',
  3: 'Þrjú efni eru á réttum stað',
};

/**
 * A first wrong try at an ordering: how many compounds stand where they belong. It never
 * says which, and an order with every compound in place is right, so the count stops one
 * short of the whole.
 */
export function orderSlip(order: readonly string[], correct: readonly string[]): string {
  const inPlace = order.filter((id, i) => correct[i] === id).length;
  return `${PLACES[inPlace] ?? `${inPlace} efni eru á réttum stað`}.`;
}
