import { useState, type ReactNode } from 'react';

import { ActionButton, SectionBar } from '@shared/components';
import { useArmedAfter, useScreenTop } from '@shared/utils';

import type { Item } from '../items';
import { ItemPractice, type Pictures, type SectionProps } from './ItemPractice';

interface TaughtSectionProps extends SectionProps {
  title: string;
  /** What the page before the practice teaches: its words, and its picture or example. */
  heading: string;
  words: ReactNode;
  beside: ReactNode;
  items: readonly Item[];
  pictures?: Pictures;
}

/** A numbered section: one page that teaches, `Byrja`, and the counted practice. */
export function TaughtSection({
  title,
  heading,
  words,
  beside,
  items,
  pictures,
  onComplete,
  onBack,
}: TaughtSectionProps) {
  const [started, setStarted] = useState(false);
  const armed = useArmedAfter(400, started);
  useScreenTop(started ? 'practice' : 'page', { anyWidth: true });

  if (started) {
    return (
      <ItemPractice
        title={title}
        items={items}
        pictures={pictures}
        onComplete={onComplete}
        onBack={onBack}
      />
    );
  }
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
