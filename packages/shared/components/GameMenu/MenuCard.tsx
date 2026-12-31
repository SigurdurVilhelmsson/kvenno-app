import type { ComponentPropsWithRef, ReactNode } from 'react';

import { CoreMark, useIsCore } from './CoreParts';
import { ExtraMark } from './ExtraMark';

/** The kinds of card that mean the same in every game, whatever the card is called. */
type MenuCardKind = 'kanna' | 'naermynd' | 'aefing' | 'tilraun';

/**
 * What a card on a game's menu is. A part's colour follows its number, so a student meets
 * the same colour at the same place in every game: blue, green, purple and orange. Only a
 * part that builds on the one before it has a number, counted from 1 down the menu, and its
 * title names what it teaches (Siggi's ruling, 2026-12-28; `section-names.test.tsx`).
 *
 * The four kinds beside the parts carry one colour each (`docs/game-ux-standard.md`,
 * "What means what"): `kanna`, where the student tries things and finds a rule, and
 * `naermynd`, what the particles do, are amber and never counted; `aefing`, practice beside
 * the sections, and `tilraun`, a virtual experiment tied to a class lab, are dashed.
 */
export type MenuCardTone = MenuCardKind | 1 | 2 | 3 | 4;

/**
 * The word and the icon of each kind. They stand here and nowhere else, so that 🔎 is
 * Kanna, 🔬 Nærmynd and 🧪 Tilraun in every game, and no other card carries one of the
 * three (`ux-standard.test.ts`). A practice keeps an icon of its own topic.
 */
const KINDS: Record<MenuCardKind, { word: string; icon?: string }> = {
  kanna: { word: 'Kanna', icon: '🔎' },
  naermynd: { word: 'Nærmynd', icon: '🔬' },
  aefing: { word: 'Æfing' },
  tilraun: { word: 'Tilraun', icon: '🧪' },
};

const AMBER = {
  card: 'border-amber-400 bg-amber-50 hover:bg-amber-100',
  title: 'text-amber-900',
  subtitle: 'text-amber-800',
};

const TONES: Record<MenuCardTone, { card: string; title: string; subtitle: string }> = {
  kanna: AMBER,
  naermynd: AMBER,
  1: {
    card: 'border-blue-400 bg-blue-50 hover:bg-blue-100',
    title: 'text-blue-800',
    subtitle: 'text-blue-600',
  },
  2: {
    card: 'border-green-400 bg-green-50 hover:bg-green-100',
    title: 'text-green-800',
    subtitle: 'text-green-700',
  },
  3: {
    card: 'border-purple-400 bg-purple-50 hover:bg-purple-100',
    title: 'text-purple-800',
    subtitle: 'text-purple-600',
  },
  4: {
    card: 'border-orange-400 bg-orange-50 hover:bg-orange-100',
    title: 'text-orange-800',
    subtitle: 'text-orange-700',
  },
  aefing: {
    card: 'border-dashed border-sky-400 bg-white hover:bg-sky-50',
    title: 'text-warm-800',
    subtitle: 'text-sky-700',
  },
  tilraun: {
    card: 'border-dashed border-teal-500 bg-white hover:bg-teal-50',
    title: 'text-warm-800',
    subtitle: 'text-teal-700',
  },
};

export interface MenuCardProps extends Omit<ComponentPropsWithRef<'button'>, 'title'> {
  tone: MenuCardTone;
  /**
   * An emoji for the topic, shown beside the text and hidden from screen readers. A section
   * and a practice name one. Kanna, Nærmynd and Tilraun carry their own and take none.
   */
  icon?: string;
  /**
   * "1. Styrkur lausnar", "Kanna", "Tveir kvarðar". A card of a kind whose title does not
   * name the kind gets the word above it (`Kanna`, `Æfing`, `Tilraun`).
   */
  title: ReactNode;
  /** One line under the title. */
  subtitle?: ReactNode;
  /** A sentence or two on what the section does. */
  description?: ReactNode;
  /**
   * The section's result once done — "6 af 8 rétt", or "Lokið" where a section cannot
   * end wrong — shown as a chip beside the title. Nothing before it is done. Green is a right
   * answer's colour, so only a full count and `Lokið` have it, and `0 af 8 rétt` has no tick.
   */
  result?: string | null;
  /**
   * The section goes beyond the course the game is taught in: the card carries the
   * `ExtraMark` chip beside its title. The section stays and counts as before.
   */
  extra?: boolean;
}

/** Whether the title already says the kind, as `Kanna` and `Kanna leysni` do. */
function namesKind(title: ReactNode, word: string): boolean {
  return typeof title === 'string' && title.split(' ').includes(word);
}

/** The result chip's look: green when all was right, grey for a part of it. */
function resultLook(result: string): { chip: string; tick: boolean } {
  const [, correct, total] = result.match(/^(\d+) af (\d+)/) ?? [];
  const whole = correct === total;
  return {
    chip: whole ? 'bg-green-700 text-white' : 'bg-warm-200 text-warm-800',
    tick: whole || correct !== '0',
  };
}

/**
 * One section of a game's menu, as pH Títrun draws it: a tinted card with a coloured
 * border, an emoji, the title with its result chip, a subtitle and a description.
 * The whole card is the button that opens the section.
 */
export function MenuCard({
  tone,
  icon,
  title,
  subtitle,
  description,
  result,
  extra = false,
  className = '',
  type = 'button',
  ...button
}: MenuCardProps) {
  const t = TONES[tone];
  const core = useIsCore(title);
  const kind = typeof tone === 'string' ? KINDS[tone] : undefined;
  const chip = result ? resultLook(result) : null;
  return (
    <button
      type={type}
      {...button}
      className={`game-card w-full p-4 sm:p-6 phone:p-3 rounded-xl border-4 ${t.card} transition-all text-left cursor-pointer ${className}`}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="text-3xl sm:text-4xl phone:text-2xl" aria-hidden="true">
          {kind?.icon ?? icon}
        </div>
        <div className="flex-1 min-w-0">
          {kind && !namesKind(title, kind.word) && (
            <div className={`text-xs font-semibold uppercase tracking-wide ${t.subtitle}`}>
              {kind.word}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-xl font-bold phone:text-lg ${t.title}`}>{title}</span>
            {core && <CoreMark />}
            {extra && <ExtraMark />}
            {chip && (
              <span
                className={`${chip.chip} text-xs px-2 py-1 rounded-full whitespace-nowrap`}
                data-result-chip
              >
                {chip.tick && '✓ '}
                {result}
              </span>
            )}
          </div>
          {subtitle && <div className={`text-sm mt-1 ${t.subtitle}`}>{subtitle}</div>}
          {description && (
            <div className="text-xs text-warm-600 mt-2 phone:mt-1">{description}</div>
          )}
        </div>
      </div>
    </button>
  );
}
