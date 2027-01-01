import { CoreParts, ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import {
  KannaCard,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
} from '@shared/components/Sections';

import { AefingScreen } from './components/AefingScreen';
import { BladScreen } from './components/BladScreen';
import { FitusyrurScreen } from './components/FitusyrurScreen';
import { FlokkarScreen } from './components/FlokkarScreen';
import { KannaScreen } from './components/KannaScreen';
import { SapaScreen } from './components/SapaScreen';
import { ThriglyseridScreen } from './components/ThriglyseridScreen';
import { AEFING_TITLE } from './data/aefing';
import { FITUSYRUR_TITLE } from './data/fitusyrur';
import { FLOKKAR_TITLE } from './data/flokkar';
import { KANNA_TITLE } from './data/kanna';
import { SAPA_TITLE } from './data/sapa';
import { THRIGLYSERID_TITLE } from './data/thriglyserid';

export const PROGRESS_KEY = 'fituefni-progress';

/** The counted sections in the order they build on each other, and the mixed practice last. */
const SECTIONS: readonly SectionCard[] = [
  {
    id: 'fitusyrur',
    tone: 1,
    icon: '〰️',
    title: FITUSYRUR_TITLE,
    description: 'Mettuð eða ómettuð? Ómega-3 eða ómega-6? Lestu það úr teikningunni.',
    Section: FitusyrurScreen,
  },
  {
    id: 'thriglyserid',
    tone: 2,
    icon: '🫒',
    title: THRIGLYSERID_TITLE,
    description: 'Búðu til fitu úr glýseróli og fitusýrum, hertu hana og finndu transfituna.',
    Section: ThriglyseridScreen,
  },
  {
    id: 'flokkar',
    tone: 3,
    icon: '🧫',
    title: FLOKKAR_TITLE,
    description: 'Þekktu vax, fosfólípíð og stera í sundur og sjáðu hvernig himna verður til.',
    Section: FlokkarScreen,
  },
  {
    id: 'sapa',
    tone: 4,
    icon: '🧼',
    title: SAPA_TITLE,
    description: 'Reiknaðu hve mikið NaOH fer í sápuna og sjáðu hvernig hún leysir fitu.',
    Section: SapaScreen,
  },
  {
    id: 'aefing',
    tone: 'aefing',
    icon: '🔀',
    title: AEFING_TITLE,
    description: 'Fitusýrur, fita, sterar og sápa í blandaðri röð.',
    Section: AefingScreen,
  },
];

/** The parts to take first in EFNA3LÍ05, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Fitusýrur', '2. Þríglýseríð', '4. Sápa'];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS, KannaScreen, BladScreen);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Fituefni" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Smjör, lýsi, frumuhimnur og sápa eiga eitt sameiginlegt: langar keðjur sem vatn laðast
            ekki að.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <KannaCard
                of={sections}
                title={KANNA_TITLE}
                description="Smjör er fast en olía fljótandi. Finndu hvað í keðjunum veldur muninum."
              />
              <SectionCards of={sections} />
              <PaperCard onClick={() => sections.setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju fituefni?</h2>
            <p className="text-sm text-amber-700">
              Fita er orkuforði líkamans og himna er utan um hverja frumu hans. Ein beygja í
              keðjunni ræður því hvort fitan er hörð, mjúk eða fljótandi.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf →
            Hendni → Sykrur → <u>Fituefni</u> → Prótein
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">Kafli 20 — Efnafræði 2e</div>
          <MoreGamesLink href="/efnafraedi/3-ar/games/" />

          <SectionsDone of={sections} />
        </div>
      </main>
    </div>
  );
}

function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

export default AppWithErrorBoundary;
