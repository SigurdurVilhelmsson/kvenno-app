import type { ReactNode } from 'react';

import { SectionBar } from '@shared/components';

export interface TeachingPageProps {
  /** The section's name, as the menu card and the practice's bar give it. */
  title: string;
  /** The page's background, which each level keeps as its own. */
  tint: string;
  onBack: () => void;
  onStart: () => void;
  children: ReactNode;
}

/**
 * The page a level opens with (`docs/game-ux-standard.md`): the bar, the
 * teaching, and one orange button. Practice follows it, so the button says
 * `Byrja`.
 */
export function TeachingPage({ title, tint, onBack, onStart, children }: TeachingPageProps) {
  return (
    <div className={`min-h-screen bg-gradient-to-b ${tint} to-white p-4 phone:p-2`}>
      <div className="mx-auto max-w-3xl">
        <SectionBar title={title} onBack={onBack} />
        <div className="space-y-5 rounded-2xl bg-white p-4 shadow-lg sm:p-8 phone:space-y-4">
          {children}
          <button
            type="button"
            onClick={onStart}
            className="w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700"
          >
            Byrja
          </button>
        </div>
      </div>
    </div>
  );
}
