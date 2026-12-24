import { CircleCheck, CircleDashed, CircleHelp, CircleX, UserCheck } from 'lucide-react';

import { MARK_LABELS, type Mark } from '../words';

const LOOKS: Record<Mark, { Icon: typeof CircleCheck; className: string }> = {
  met: { Icon: CircleCheck, className: 'border-green-200 bg-green-50 text-green-800' },
  partly: { Icon: CircleDashed, className: 'border-amber-200 bg-amber-50 text-amber-900' },
  missing: { Icon: CircleX, className: 'border-red-200 bg-red-50 text-red-800' },
  unmarked: { Icon: CircleHelp, className: 'border-warm-300 bg-warm-100 text-warm-700' },
  teacher: { Icon: UserCheck, className: 'border-blue-200 bg-blue-50 text-blue-800' },
};

/** A verdict as a word with an icon. The word carries it: the colour only repeats it. */
export function MarkChip({ mark }: { mark: Mark }) {
  const { Icon, className } = LOOKS[mark];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${className}`}
    >
      <Icon size={14} aria-hidden="true" />
      {MARK_LABELS[mark]}
    </span>
  );
}
