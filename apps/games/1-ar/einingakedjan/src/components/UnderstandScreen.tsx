import { ActionButton, SectionBar } from '@shared/components';
import { useEscapeKey } from '@shared/hooks';

import { Lesson } from './Lesson';
import { ratioById } from '../data/ratios';

interface UnderstandScreenProps {
  /** `Byrja` was pressed: the practice set follows. */
  onComplete: () => void;
  onBack: () => void;
}

/**
 * Skilja: a teaching page (`docs/game-ux-standard.md`). It opens with the
 * `SectionBar` and ends in `Byrja`, which goes on to Æfa.
 *
 * It teaches the ratios the two sets after it use: molar mass, density and the
 * coefficients of an equation. Molarity is taught on the page that opens the
 * set with solutions, since the course reaches solutions a chapter later.
 */
export function UnderstandScreen({ onComplete, onBack }: UnderstandScreenProps) {
  useEscapeKey(onBack);

  return (
    <div className="mx-auto max-w-3xl">
      <SectionBar title="Skilja" onBack={onBack} />

      <div className="mb-5 rounded-xl bg-white p-5 shadow-sm phone:mb-3 phone:p-3">
        <h2 className="text-xl font-bold text-warm-800 phone:text-base">
          Hvert hlutfall er í raun tvö
        </h2>
        <p className="mt-2 text-warm-700">
          Sérhver staðreynd sem tengir tvær einingar má skrifa sem brot — og brotið má snúa við án
          þess að staðreyndin breytist. Bæði brotin eru jöfn einum, svo það breytir aldrei stærðinni
          sem þú ert með að margfalda með þeim. Það eina sem breytist er{' '}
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
          statement="Eðlismassi segir hvað hver millilítri af efninu vegur. Etanól er 0,789 g/mL, sem er ástæðan fyrir því að það flýtur ofan á vatni."
          equivalence={ratioById('edlismassi-etanol')}
          forwardUse="millilítrar verða að grömmum."
          flippedUse="grömm verða að millilítrum."
        />
      </div>

      <div className="mt-5 rounded-xl border-2 border-amber-300 bg-amber-50 p-5 phone:mt-3 phone:p-3">
        <h3 className="font-semibold text-amber-900">Og eitt hlutfall í viðbót: efnajafnan</h3>
        <p className="mt-2 text-sm text-amber-900">
          Stuðlarnir í stilltri efnajöfnu eru líka hlutfall — en aðeins á milli{' '}
          <strong>móla</strong>, aldrei á milli gramma. Í jöfnunni 2 Mg + O₂ → 2 MgO stendur 2 mól
          Mg á móti 2 mólum MgO. Það er eina hlutfallið í leiknum sem færir þig á milli tveggja
          ólíkra efna, og þess vegna þarftu alltaf að komast inn í mól áður en þú notar það.
        </p>
      </div>

      <div className="mt-6 flex phone:mt-4">
        <ActionButton onClick={onComplete}>Byrja</ActionButton>
      </div>
    </div>
  );
}
