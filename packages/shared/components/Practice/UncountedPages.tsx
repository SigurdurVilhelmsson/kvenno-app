import { type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { useItemTop, useScreenTop } from '../../utils/reveal';
import { Unbroken } from './ExplorePage';
import { PredictionStep, type PredictionOption } from './PredictionStep';
import { ResultScreen } from './ResultScreen';
import { SectionBar } from './SectionBar';

/** What the menu hands a part that is not counted. */
export interface UncountedProps {
  onBack: () => void;
  onComplete: () => void;
}

export interface UncountedPagesProps extends UncountedProps {
  title: string;
  summary: string;
  /** One page after another. Each is handed what its own `Áfram` does. */
  pages: readonly ((next: () => void) => ReactNode)[];
}

/** A part to try things in: its pages in order, and one sentence on what they showed. */
export function UncountedPages({ title, summary, pages, onBack, onComplete }: UncountedPagesProps) {
  const [page, setPage] = useKept('UncountedPages.page', 0);
  const done = page >= pages.length;
  const cardRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={title} onMenu={onBack}>
        <Unbroken text={summary} />
      </ResultScreen>
    );
  }
  const next = () => {
    if (page === pages.length - 1) onComplete();
    setPage((n) => n + 1);
  };
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={title}
        onBack={onBack}
        position={{ current: page + 1, total: pages.length }}
      />
      <div ref={cardRef} key={page}>
        {pages[page](next)}
      </div>
    </div>
  );
}

/** A `PredictionStep` as data. Braces keep a part of a sentence on one line. */
export interface PredictionCard {
  setup: string;
  question: string;
  options: PredictionOption[];
  outcome: string;
  explanation: string;
}

/** Predict, then see, with one picture that opens on the outcome. */
export function PredictionPage({
  card,
  picture,
  onDone,
}: {
  card: PredictionCard;
  picture: (revealed: boolean) => ReactNode;
  onDone: () => void;
}) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">
            <Unbroken text={card.setup} />
          </p>
          <div className="mt-2">{picture(revealed)}</div>
        </>
      )}
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={<Unbroken text={card.explanation} />}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}
