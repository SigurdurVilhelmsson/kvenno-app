import { useState } from 'react';

import { LABS } from '../../data/labs';
import { KEPT, type OldReview, type SavedReview } from '../history';
import { when } from '../words';

const BUTTON =
  'rounded-lg border-2 border-warm-300 px-3 py-1.5 text-sm font-medium text-warm-700 transition hover:border-kvenno-orange hover:text-kvenno-orange-700';

function Row({
  title,
  savedAt,
  onOpen,
  onDelete,
}: {
  title: string;
  savedAt: string;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const date = when(savedAt);
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-warm-900">{title}</p>
        {date && <p className="text-sm text-warm-600">{date}</p>}
      </div>
      {asking ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="text-sm text-warm-800">Eyða þessari yfirferð?</span>
          <button type="button" className={BUTTON} onClick={onDelete}>
            Já, eyða
          </button>
          <button type="button" className={BUTTON} onClick={() => setAsking(false)}>
            Hætta við
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 gap-2">
          <button type="button" className={BUTTON} onClick={onOpen}>
            Opna<span className="sr-only">: {title}</span>
          </button>
          <button type="button" className={BUTTON} onClick={() => setAsking(true)}>
            Eyða<span className="sr-only">: {title}</span>
          </button>
        </div>
      )}
    </li>
  );
}

/** The title an old result is listed under: its lab, where the old id is one of today's. */
export function oldTitle(old: OldReview): string {
  const lab = LABS.find((entry) => entry.id === old.lab);
  return lab ? `${lab.title} · eldri endurgjöf` : 'Eldri endurgjöf';
}

/** The reviews kept in this browser, to open again or delete. */
export function History({
  reviews,
  old,
  onOpen,
  onOpenOld,
  onDelete,
  onDeleteOld,
}: {
  reviews: SavedReview[];
  old: OldReview[];
  onOpen: (review: SavedReview) => void;
  onOpenOld: (review: OldReview) => void;
  onDelete: (review: SavedReview) => void;
  onDeleteOld: (review: OldReview) => void;
}) {
  if (reviews.length === 0 && old.length === 0) return null;
  return (
    <section
      aria-labelledby="fyrri-yfirferdir"
      className="mt-6 rounded-lg bg-surface-raised p-5 shadow-lg sm:p-6"
    >
      <h2 id="fyrri-yfirferdir" className="font-heading text-2xl font-bold text-warm-900">
        Fyrri yfirferðir
      </h2>
      <p className="mt-1 text-warm-600">
        Þær eru aðeins geymdar í þessum vafra, mest {KEPT} í einu.
      </p>
      <ul className="mt-2 divide-y divide-warm-100">
        {reviews.map((review) => (
          <Row
            key={review.id}
            title={`${review.assessment.lab.title} · ${review.assessment.handIn.title}`}
            savedAt={review.savedAt}
            onOpen={() => onOpen(review)}
            onDelete={() => onDelete(review)}
          />
        ))}
        {old.map((review) => (
          <Row
            key={`eldri-${review.id}`}
            title={oldTitle(review)}
            savedAt={review.savedAt}
            onOpen={() => onOpenOld(review)}
            onDelete={() => onDeleteOld(review)}
          />
        ))}
      </ul>
    </section>
  );
}
