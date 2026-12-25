/**
 * A lab's own entries stand under the rule of the report standard that they fill, as on the
 * printed checklist: the rule once, then its entries. Entries that follow one another under one
 * rule make a group; a criterion of the standard itself is a group of one with no rule.
 */
export interface Ruled {
  rule?: { id: string; text: string; note?: string };
}

export interface RuleGroup<T extends Ruled> {
  rule?: NonNullable<Ruled['rule']>;
  items: T[];
}

export function byRule<T extends Ruled>(items: T[]): RuleGroup<T>[] {
  const groups: RuleGroup<T>[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (item.rule && last?.rule?.id === item.rule.id) last.items.push(item);
    else groups.push({ rule: item.rule, items: [item] });
  }
  return groups;
}
