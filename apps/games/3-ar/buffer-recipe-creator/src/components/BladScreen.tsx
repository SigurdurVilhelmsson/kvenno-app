import { PaperSection } from '@shared/components/PaperTasks';

import { PAPER_TASKS } from '../data/bladaverkefni';

export const BladScreen = ({ onBack }: { onBack: () => void }) => (
  <PaperSection tasks={PAPER_TASKS} onBack={onBack} />
);
