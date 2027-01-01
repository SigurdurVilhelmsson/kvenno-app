import type { ReactNode } from 'react';

import { PaperSection } from '@shared/components/PaperTasks';

import { FOLLOWED, PAPER_TASKS, PEPTIDES, stretchesOf } from '../data/bladaverkefni';
import { signed } from '../data/hledsla';
import { aminoInWords, peptideInWords, PeptideView } from './PeptideView';

const FIGURES: Record<string, ReactNode> = {
  ...Object.fromEntries(
    Object.entries(PEPTIDES).map(([id, peptide]) => [
      id,
      <PeptideView key={id} peptide={peptide} label={peptideInWords(peptide)} tinted />,
    ])
  ),
  ...Object.fromEntries(
    Object.entries(FOLLOWED).map(([id, { amino }]) => [
      id,
      <ol key={id} className="flex flex-wrap items-end justify-center gap-x-5 gap-y-3">
        {stretchesOf(amino).map(({ form, charge }) => (
          <li key={charge}>
            <PeptideView peptide={[amino]} form={form} label={aminoInWords(amino, form)} />
            <p className="text-center text-sm font-bold text-warm-700">{signed(charge)}</p>
          </li>
        ))}
      </ol>,
    ])
  ),
};

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 px-3 py-4 sm:p-4 phone:pt-2">
    <PaperSection tasks={PAPER_TASKS} onBack={onBack} figures={FIGURES} />
  </div>
);
