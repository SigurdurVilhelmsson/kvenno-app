import { ActionButton, SectionBar } from '@shared/components';
import { useEscapeKey } from '@shared/hooks';

import { ratioById } from '../data/ratios';
import { Lesson } from './Lesson';

interface UnderstandScreenProps {
  /** `Byrja` was pressed: the practice set follows. */
  onComplete: () => void;
  onBack: () => void;
}

/**
 * Part 1: a teaching page (`docs/game-ux-standard.md`). It opens with the
 * `SectionBar` and ends in `Byrja`, which goes on to part 2.
 *
 * It teaches the ratios the two sets after it use: molar mass, density and the
 * coefficients of an equation. Molarity is taught on the page that opens the
 * set with solutions, since the course reaches solutions a chapter later.
 */
export function UnderstandScreen({ onComplete, onBack }: UnderstandScreenProps) {
  useEscapeKey(onBack);

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar title="1. Hlutfall sem brot" onBack={onBack} />

      <div className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3">
        <h2 className="text-xl font-bold text-warm-800 phone:text-base">
          Hvert hlutfall er í raun tvö
        </h2>
        <p className="mt-2 text-warm-700">
          Sérhverja staðreynd sem tengir tvær einingar má skrifa sem brot og brotinu má snúa við án
          þess að staðreyndin breytist. Bæði brotin eru jöfn einum, svo stærðin sem þú ert með
          breytist ekki þótt þú margfaldir með þeim. Það eina sem breytist er{' '}
          <strong>hvaða eining styttist út</strong>.
        </p>
        <p className="mt-2 text-warm-700">
          Þess vegna er engin þörf á að muna „hvor talan á að vera uppi“. Þú velur þá átt sem lætur
          einingina sem þú vilt losna við lenda í nefnaranum.
        </p>
      </div>

      <div className="space-y-5 phone:space-y-3">
        <Lesson
          heading="Mólmassi"
          statement="Mólmassi segir hvað eitt mól af efninu vegur. Fyrir magnesíum: 24,31 g í hverju móli."
          equivalence={ratioById('mm-Mg')}
          forwardUse="mól verða að grömmum."
          flippedUse="grömm verða að mólum."
        />
        <Lesson
          heading="Eðlismassi"
          statement="Eðlismassi segir hvað hver millilítri af efninu vegur. Eðlismassi etanóls er 0,789 g/mL, svo hver millilítri af því er léttari en millilítri af vatni, sem vegur 1,00 g."
          equivalence={ratioById('edlismassi-etanol')}
          forwardUse="millilítrar verða að grömmum."
          flippedUse="grömm verða að millilítrum."
        />
      </div>

      <div className="mt-5 rounded-xl bg-white p-5 shadow-sm phone:mt-3 phone:p-3">
        <h3 className="text-lg font-semibold text-warm-800">Stuðlar í efnajöfnu</h3>
        <p className="mt-2 text-warm-700">
          Stuðlarnir í stilltri efnajöfnu eru líka hlutfall, á milli <strong>móla</strong> eða á
          milli einda (atóma, sameinda eða formúlueininga), en aldrei á milli gramma. Í jöfnunni{' '}
          <span className="whitespace-nowrap">2Mg + O₂ → 2MgO</span> standa 2 mól af Mg á móti 2
          mólum af MgO. Það er eina hlutfallið hér sem færir þig frá einu efni yfir í annað og þess
          vegna þarftu að komast í mól áður en þú notar það.
        </p>
      </div>

      <div className="mt-6 flex phone:mt-4">
        <ActionButton onClick={onComplete}>Áfram</ActionButton>
      </div>
    </div>
  );
}
