import { type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { useArmedAfter } from '../../utils/armed';
import { useScreenTop } from '../../utils/reveal';
import { ItemPractice, type ItemPracticeProps } from './ItemPractice';
import { ActionButton } from './PracticeActions';
import { SectionBar } from './SectionBar';

export interface TaughtSectionProps extends ItemPracticeProps {
  /** What the page before the practice teaches: its words, and its picture or example. */
  heading: string;
  words: ReactNode;
  beside: ReactNode;
}

/** A numbered section: one page that teaches, `Byrja`, and the counted practice. */
export function TaughtSection({ heading, words, beside, ...practice }: TaughtSectionProps) {
  const { title, onBack } = practice;
  const [started, setStarted] = useKept('TaughtSection.started', false);
  const armed = useArmedAfter(400, started);
  useScreenTop(started ? 'practice' : 'page', { anyWidth: true });

  if (started) return <ItemPractice {...practice} />;
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar title={title} onBack={onBack} />
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 lg:grid lg:grid-cols-2 lg:gap-x-6 phone:mb-3 phone:p-3">
        <div className="space-y-3 text-warm-700 phone:text-sm">
          <h2 className="text-xl font-bold text-warm-800 phone:text-lg">{heading}</h2>
          {words}
        </div>
        <div className="mt-4 space-y-3 lg:mt-0 phone:mt-3">{beside}</div>
      </div>
      <div className="mx-auto flex max-w-2xl">
        <ActionButton onClick={armed(() => setStarted(true))}>Byrja</ActionButton>
      </div>
    </div>
  );
}
