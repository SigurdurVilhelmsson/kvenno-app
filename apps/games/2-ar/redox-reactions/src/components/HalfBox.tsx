import type { ReactNode } from 'react';

import { HALF_STYLE, type Half } from '../data/colors';

interface HalfBoxProps {
  /** Which half of the reaction it is about: oxun is orange and afoxun blue, always. */
  half: Half;
  heading: ReactNode;
  /** Where the box is a part of its page: the level its heading has among the page's others. */
  level?: 2 | 3;
  /** The heading is where a new item starts: `useItemTop` focuses it after `Næsta`. */
  itemStart?: boolean;
  /** The half-reaction, on a line of its own. */
  equation?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * A box about one half of a redox reaction. Every box on oxun and every box on afoxun in the
 * game is this one, so the two colours cannot change places from one screen to the next.
 */
export function HalfBox({
  half,
  heading,
  level,
  itemStart = false,
  equation,
  children,
  className = '',
}: HalfBoxProps) {
  const look = HALF_STYLE[half];
  const Title = level ? (`h${level}` as const) : 'p';
  return (
    <div
      data-half={half}
      className={`rounded-lg border p-3 text-sm phone:p-2 ${look.box} ${look.text} ${className}`}
    >
      <Title data-item-start={itemStart ? '' : undefined} className={`font-bold ${look.heading}`}>
        {heading}
      </Title>
      {equation && <p className="font-mono">{equation}</p>}
      {children}
    </div>
  );
}
