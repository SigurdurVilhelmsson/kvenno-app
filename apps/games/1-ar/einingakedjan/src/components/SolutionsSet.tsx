import { ActionButton, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useEscapeKey } from '@shared/hooks';
import { useScreenTop } from '@shared/utils';

import { problemsForSet } from '../data/problems';
import { ratioById } from '../data/ratios';
import { ChainBuilder } from './ChainBuilder';
import { Lesson } from './Lesson';

/** The set's name, on its menu card and in its bar. */
export const SOLUTIONS_TITLE = 'Keðjur með mólstyrk';

interface SolutionsSetProps {
  onComplete: () => void;
  onBack: () => void;
}

/** The page that teaches molarity as a ratio. Its own component, so Escape is its alone. */
function MolarityPage({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  useEscapeKey(onBack);
  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar title={SOLUTIONS_TITLE} onBack={onBack} />

      <div className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3">
        <h2 className="text-xl font-bold text-warm-800 phone:text-base">
          Mólstyrkur er líka hlutfall
        </h2>
        <p className="mt-2 text-warm-700">
          Í þessum dæmum er efnið í lausn. Þá mælir þú rúmmál lausnarinnar og mólstyrkurinn segir
          hve mörg mól af efninu eru í hverjum lítra. Hann er hlutfall eins og mólmassi og
          eðlismassi. Honum má snúa við á sama hátt.
        </p>
        <p className="mt-2 text-warm-700">
          Mólstyrkur er gefinn á <strong>lítra</strong>. Rúmmál sem er mælt í millilítrum þarf því
          fyrst að verða að lítrum.
        </p>
        <p className="mt-2 text-warm-700">
          Á spjöldunum merkir (aq) að efnið er uppleyst í vatni:{' '}
          <span className="whitespace-nowrap">1 L NaOH(aq)</span> er einn lítri af NaOH-lausn.
        </p>
      </div>

      <Lesson
        heading="Mólstyrkur"
        statement="Mólstyrkur (M) segir hversu mörg mól af leystu efni eru í hverjum lítra af lausn. 0,100 M NaOH þýðir 0,100 mól NaOH í hverjum lítra lausnar."
        equivalence={ratioById('molstyrkur-NaOH-0100')}
        forwardUse="lítrar af lausn verða að mólum af leystu efni."
        flippedUse="mól af leystu efni verða að lítrum af lausn."
      />

      <div className="mt-6 flex phone:mt-4">
        <ActionButton onClick={onStart}>Byrja</ActionButton>
      </div>
    </div>
  );
}

/**
 * The set with solutions: chains in which molarity is one of the ratios.
 *
 * It is practice beside the four phases, for after the course has reached
 * solutions, a chapter later than the stoichiometry the phases cover. A set
 * that can be opened before its topic has been taught opens with a teaching
 * page (teach before test): molarity as a ratio with two directions, which was
 * one of part 1's three lessons while the game was one block.
 */
export function SolutionsSet({ onComplete, onBack }: SolutionsSetProps) {
  const [started, setStarted] = useKept('SolutionsSet.started', false);

  // `Byrja` replaces the page with the first problem: start at its top, at any
  // width, with focus on the bar's heading.
  useScreenTop(started, { anyWidth: true });

  if (!started) return <MolarityPage onStart={() => setStarted(true)} onBack={onBack} />;

  return (
    <ChainBuilder
      title={SOLUTIONS_TITLE}
      problems={problemsForSet('lausnir')}
      predictBeforeSolving={false}
      onComplete={onComplete}
      onBack={onBack}
    />
  );
}
