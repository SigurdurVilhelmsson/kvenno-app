import type { ReactNode } from 'react';

/**
 * The box on an explanation page. Its colour means one thing in every game, so there are
 * three kinds and no others (`docs/game-ux-standard.md`, "What means what"):
 *
 * - `plain`: ordinary text or an example, set apart. No colour.
 * - `remember`: the rule to take away. Blue, and it opens on the word `Mundu`.
 * - `watch`: an exception or a common mistake. Amber, and it opens on the word `Athugaðu`.
 *
 * Green and red are a verdict's, and never colour an explanation.
 */
export type InfoBoxKind = 'plain' | 'remember' | 'watch';

const LOOK: Record<InfoBoxKind, { box: string; heading: string; word: string | null }> = {
  plain: { box: 'border-warm-200 bg-warm-50 text-warm-700', heading: 'text-warm-800', word: null },
  remember: {
    box: 'border-blue-200 bg-blue-50 text-blue-900',
    heading: 'text-blue-800',
    word: 'Mundu',
  },
  watch: {
    box: 'border-amber-200 bg-amber-50 text-amber-900',
    heading: 'text-amber-900',
    word: 'Athugaðu',
  },
};

export interface InfoBoxProps {
  kind?: InfoBoxKind;
  /** What a plain box is about. The other two are headed by their own word. */
  heading?: ReactNode;
  /** Where the box is a part of its page: the level its heading has among the page's others. */
  level?: 2 | 3;
  children: ReactNode;
  /** Layout only: margins, alignment. Never a colour. */
  className?: string;
}

export function InfoBox({
  kind = 'plain',
  heading,
  level,
  children,
  className = '',
}: InfoBoxProps) {
  const look = LOOK[kind];
  const title = look.word ?? heading;
  const Title = level ? (`h${level}` as const) : 'p';
  return (
    <div
      data-info-box={kind}
      className={`rounded-lg border p-4 text-sm leading-relaxed phone:p-3 ${look.box} ${className}`}
    >
      {title && <Title className={`mb-1 font-bold ${look.heading}`}>{title}</Title>}
      {children}
    </div>
  );
}
