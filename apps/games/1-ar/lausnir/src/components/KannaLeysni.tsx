import { InfoBox, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { useArmedAfter, useIsWide } from '@shared/utils';

import {
  KANNA_LEYSNI_TITLE,
  SolubilityExplorer,
  useSolubilityExplorer,
} from './SolubilityExplorer';

/**
 * Kanna leysni: the solubility curves, as a page to try things on
 * (`docs/game-ux-standard.md`), in front of part 2, whose temperature
 * questions are read off them. It had no card of its own until Siggi ruled
 * that it gets one (2026-12-24); until then the only way to it was the grey
 * button inside part 2, which is still there.
 *
 * Nothing is graded or counted. A line says what is left to try, the slider
 * and the gases. Once both are done, what to take from the curves stands
 * there, with the one orange button. `Byrja` marks the page done and opens
 * part 2, the practice that follows it.
 *
 * On a laptop the chart and its slider are on the left and the rest, the way
 * on included, on the right, so nothing is under the screen at 1366 by 768.
 */

interface KannaLeysniProps {
  /** `Byrja`: the page is done and part 2 follows. */
  onComplete: () => void;
  onBack: () => void;
}

/** What is left to try, until there is nothing. */
export const TRY_BOTH = 'Prófaðu að draga sleðann og skoða lofttegundirnar.';
export const TRY_SLIDER = 'Prófaðu að draga sleðann.';
export const TRY_GASES = 'Skoðaðu nú lofttegundirnar.';

const ORANGE =
  'mt-3 w-full rounded-xl bg-kvenno-orange-600 px-3 py-3 font-bold text-white transition-colors hover:bg-kvenno-orange-700';

export function KannaLeysni({ onComplete, onBack }: KannaLeysniProps) {
  const explorer = useSolubilityExplorer();
  const [moved, setMoved] = useKept('KannaLeysni.moved', false);
  const [gases, setGases] = useKept('KannaLeysni.gases', false);
  if (explorer.kind === 'gas' && !gases) setGases(true);
  const ready = moved && gases;
  // The button appears under the student's hand: a tap that was still on its
  // way to the slider or a choice must not press it.
  const armed = useArmedAfter(400, ready);

  const wide = useIsWide();

  const onward = ready ? (
    <>
      <InfoBox kind="remember" level={2}>
        <ul className="list-disc space-y-1 pl-4">
          <li>
            Flest föst efni leysast betur í heitu vatni, en mismiklu munar: miklu hjá KNO₃, næstum
            engu hjá NaCl.
          </li>
          <li>
            Nokkur föst efni leysast verr í heitu vatni, til dæmis CaSO₄. Hafðu það eitt valið til
            að sjá ferilinn.
          </li>
          <li>Lofttegundir leysast verr í heitu vatni en köldu.</li>
        </ul>
      </InfoBox>
      <button type="button" onClick={armed(onComplete)} className={ORANGE}>
        Byrja
      </button>
    </>
  ) : (
    <p role="status" className="py-2 text-center text-sm font-semibold text-warm-700">
      {moved ? TRY_GASES : gases ? TRY_SLIDER : TRY_BOTH}
    </p>
  );

  return (
    <div className={`mx-auto ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <SectionBar title={KANNA_LEYSNI_TITLE} onBack={onBack} />
      <div className="mb-4 rounded-xl bg-white p-4 shadow-md sm:p-6 phone:mb-3 phone:p-3">
        <SolubilityExplorer
          state={explorer}
          onTemperatureMoved={() => setMoved(true)}
          columns={wide}
          aside={onward}
        />
      </div>
    </div>
  );
}

export default KannaLeysni;
