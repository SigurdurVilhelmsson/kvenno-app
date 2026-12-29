/**
 * The name tray of "Lengsta keðjan", and what the screen says about an answer.
 *
 * A name is put together from three parts, in the order the textbook builds it
 * (efnafræði 2e, m68846): where the branches sit, what the branches are, and the name of
 * the longest chain. The student picks each part from a row of chips. Everything here is
 * worked out from the `SkeletonName` the engine read off the student's own chain, so the
 * tray, the verdict and the explanation cannot disagree with the drawing.
 */

import { CHAIN_STEMS } from '@shared/engine/organicStems';

import { locantText, type SkeletonName } from './skeleton';

/** The branches the tray offers: one or more of one kind. Every practice drawing needs one. */
export const BRANCH_CHOICES = ['metýl', 'etýl', 'dímetýl', 'trímetýl'] as const;

/** The chains the tray offers, as the game's stems spell them: bútan to heptan. */
export const PARENT_CHOICES = [4, 5, 6, 7].map((carbons) => `${CHAIN_STEMS[carbons]}an`);

/**
 * Four rows of numbers to choose from: the right ones, the ones the other end of the chain
 * gives, each of those with a repeated number written once (the slip in "2-dímetýl"), and
 * neighbours until there are four. In rising order, so the place says nothing.
 */
export function locantChoices(right: number[], otherEnd: number[]): string[] {
  const options = new Set([locantText(right), locantText(otherEnd)]);
  const add = (numbers: number[]) => {
    if (options.size < 4 && numbers.every((n) => n >= 1)) options.add(locantText(numbers));
  };
  add([...new Set(right)]);
  add([...new Set(otherEnd)]);
  for (let shift = 1; options.size < 4; shift++) {
    add(right.map((n) => n + shift));
    add(right.map((n) => n - shift));
  }
  return [...options].sort((a, b) => a.localeCompare(b, 'is', { numeric: true }));
}

export interface NamePick {
  locants: string | null;
  branch: string | null;
  parent: string | null;
}

export const EMPTY_PICK: NamePick = { locants: null, branch: null, parent: null };

/** The three parts of the right name, as the chips spell them. */
export function nameParts(name: SkeletonName): { locants: string; branch: string; parent: string } {
  const [group] = name.groups;
  return {
    locants: locantText(group.locants),
    branch: `${group.multiplier}${group.alkyl}`,
    parent: name.parent,
  };
}

/** The name as picked so far, with `blank` standing for a part not picked yet. */
export function pickedName(pick: NamePick, blank = '…'): string {
  const part = (value: string | null) => value ?? ` ${blank} `;
  return `${part(pick.locants)}-${part(pick.branch)}${part(pick.parent)}`.trim();
}

/** True once all three parts are picked. */
export const isComplete = (pick: NamePick): boolean =>
  pick.locants !== null && pick.branch !== null && pick.parent !== null;

export type NamePart = 'parent' | 'branch' | 'locants';

/** The parts of a picked name that are wrong, in the order the name is worked out. */
export function wrongParts(name: SkeletonName, pick: NamePick): NamePart[] {
  const right = nameParts(name);
  return (['parent', 'branch', 'locants'] as const).filter((part) => pick[part] !== right[part]);
}

/**
 * What to look at again for each wrong part. Says what the part means, never what it is.
 * `branches` is how many branches the molecule has: one branch has one number.
 */
const lookAgain = (part: NamePart, branches: number): string => {
  if (part === 'parent') {
    return 'Nafn keðjunnar ræðst af því hve mörg kolefni eru í lengstu keðjunni, þau sem eru númeruð.';
  }
  if (part === 'branch') {
    return 'Nafn hliðarhóps ræðst af fjölda kolefna í honum (metýl eitt, etýl tvö), og dí- eða trí- segir hve margir hliðarhóparnir eru.';
  }
  return branches === 1
    ? 'Talan segir við hvaða kolefni keðjunnar hliðarhópurinn er tengdur. Lestu hana af tölunum á myndinni.'
    : 'Hver hliðarhópur fær tölu kolefnisins sem hann er tengdur við, líka þegar tveir eru tengdir við sama kolefni.';
};

/** The first verdict on a wrong name: which part to look at again, without the answer. */
export function nameHint(name: SkeletonName, pick: NamePick): string {
  const branches = name.groups[0].locants.length;
  return wrongParts(name, pick)
    .map((part) => lookAgain(part, branches))
    .join(' ');
}

const CARBONS_IN_BRANCH: Record<number, string> = {
  1: 'einu kolefni',
  2: 'tveimur kolefnum',
  3: 'þremur kolefnum',
};

/** `2 og 3`, `2, 2 og 4`. */
export const listed = (numbers: number[]): string =>
  numbers.length === 1
    ? String(numbers[0])
    : `${numbers.slice(0, -1).join(', ')} og ${numbers[numbers.length - 1]}`;

/**
 * How the name is read off the drawing, part by part: shown with a right answer, and with
 * the name once the second try has gone wrong too. `otherEnd` is what the other end of the
 * chain would have given the branches.
 */
export function explainName(name: SkeletonName, otherEnd: number[]): string {
  const [group] = name.groups;
  const count = group.locants.length;
  const size = CARBONS_IN_BRANCH[group.size];
  const chain = `Lengsta keðjan hefur ${name.chainLength} kolefni: ${name.parent}.`;
  const branches =
    count === 1
      ? `Á henni er einn hliðarhópur með ${size}: ${group.alkyl}.`
      : count === 2
        ? `Á henni eru tveir hliðarhópar með ${size} hvor: ${group.multiplier}${group.alkyl}.`
        : `Á henni eru þrír hliðarhópar með ${size} hver: ${group.multiplier}${group.alkyl}.`;
  const sameCarbon = count === 2 && group.locants[0] === group.locants[1];
  const where =
    count === 1
      ? `Hann er tengdur við kolefni ${group.locants[0]}`
      : sameCarbon
        ? `Þeir eru báðir tengdir við kolefni ${group.locants[0]}`
        : `Þeir eru tengdir við kolefni ${listed(group.locants)}`;
  const numbering = `talið frá þeim enda sem gefur lægri tölur (${locantText(
    group.locants
  )}, ekki ${locantText(otherEnd)}).`;
  // A number for every side group: the one thing a name with two on one carbon gets wrong.
  const repeated = new Set(group.locants).size < count;
  const each = repeated ? ' Hver hliðarhópur fær sína tölu, svo að talan er skrifuð aftur.' : '';
  return `${chain} ${branches} ${where}, ${numbering}${each}`;
}

/**
 * The numbered drawing in words, for a screen reader: what a sighted student reads off the
 * picture before naming it, and no more. It gives counts and places, never a part of the name.
 */
export function describeNumbered(name: SkeletonName): string {
  const branches = name.groups.flatMap((group) =>
    group.locants.map(
      (locant) =>
        `Hliðarhópur með ${CARBONS_IN_BRANCH[group.size]} er tengdur við kolefni ${locant}.`
    )
  );
  return `Lengsta keðjan er merkt og númeruð, ${name.chainLength} kolefni. ${branches.join(' ')}`;
}

/** Where the branches sit counted from one end, as a sentence for the numbering step. */
export function numberingStatus(locants: number[]): string {
  return locants.length === 1
    ? `Talið frá þessum enda er hliðarhópurinn tengdur við kolefni ${locants[0]}.`
    : `Talið frá þessum enda eru hliðarhóparnir tengdir við kolefni ${listed(locants)}.`;
}

/** Why a marked set of carbons is not the longest chain. `tries` counts this check. */
export function chainHint(
  trace: { kind: 'apart' } | { kind: 'forked' } | { kind: 'chain'; length: number },
  longest: number,
  tries: number
): string {
  const told = tries >= 2 ? ` Lengsta keðjan hefur ${longest} kolefni.` : '';
  if (trace.kind === 'apart') {
    return `Kolefnin sem þú merktir hanga ekki öll saman. Keðja er óslitin röð kolefna sem eru tengd hvert við annað.${told}`;
  }
  if (trace.kind === 'forked') {
    return `Eitt merkta kolefnið tengist þremur merktum kolefnum. Keðja greinist ekki: hvert kolefni í henni tengist í mesta lagi tveimur öðrum kolefnum keðjunnar.${told}`;
  }
  if (trace.length === 1) {
    return `Þú merktir eitt kolefni. Merktu öll kolefnin í lengstu keðjunni.${told}`;
  }
  return `Þetta er keðja með ${trace.length} kolefnum, en í sameindinni er lengri keðja. Keðja má beygja fyrir horn: það skiptir ekki máli hvernig hún er teiknuð.${told}`;
}

/** Why the end picked is not the one to number from. */
export function numberingHint(picked: number[], right: number[]): string {
  const rule = 'Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.';
  // Both ends meet their first branch at the same number: the next number decides.
  const tie =
    picked[0] === right[0] ? ' Þegar fyrsta talan er sú sama frá báðum endum ræður sú næsta.' : '';
  return `${numberingStatus(picked)} ${rule}${tie}`;
}
