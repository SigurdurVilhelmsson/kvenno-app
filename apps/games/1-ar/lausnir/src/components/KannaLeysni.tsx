import { useState } from 'react';

import { SectionBar } from '@shared/components';
import { useArmedAfter, useIsWide } from '@shared/utils';

import {
  KANNA_LEYSNI_TITLE,
  SolubilityExplorer,
  useSolubilityExplorer,
} from './SolubilityExplorer';

/**
 * Kanna leysni: the solubility curves, as a page to try things on
 * (`docs/game-ux-standard.md`), in front of Stig 2, whose temperature
 * questions are read off them. It had no card of its own until Siggi ruled
 * that it gets one (2026-12-24); until then the only way to it was the grey
 * button inside Stig 2, which is still there.
 *
 * Nothing is graded or counted. A line says what is left to try, the slider,
 * and the one orange button stands there once it has been moved. `Byrja`
 * marks the page done and opens Stig 2, the practice that follows it.
 *
 * On a laptop the chart and its slider are on the left and the rest, the way
 * on included, on the right, so nothing is under the screen at 1366 by 768.
 */

interface KannaLeysniProps {
  /** `Byrja`: the page is done and Stig 2 follows. */
  onComplete: () => void;
  onBack: () => void;
}

export const TRY_LINE = 'Prófaðu að draga sleðann.';

const ORANGE =
  'w-full rounded-xl bg-kvenno-orange px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-600';

export function KannaLeysni({ onComplete, onBack }: KannaLeysniProps) {
  const explorer = useSolubilityExplorer();
  const [moved, setMoved] = useState(false);
  // The button appears under the student's hand as the slider moves: a tap
  // that was still on its way to the slider must not press it.
  const armed = useArmedAfter(400, moved);

  const wide = useIsWide();

  const onward = moved ? (
    <button type="button" onClick={armed(onComplete)} className={ORANGE}>
      Byrja
    </button>
  ) : (
    <p role="status" className="py-3 text-center text-sm text-warm-600">
      {TRY_LINE}
    </p>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <SectionBar title={KANNA_LEYSNI_TITLE} onBack={onBack} />
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
        <SolubilityExplorer
          state={explorer}
          onTemperatureMoved={() => setMoved(true)}
          insightLevel={2}
          columns={wide}
          aside={onward}
        />
      </div>
      {!wide && onward}
    </div>
  );
}

export default KannaLeysni;
