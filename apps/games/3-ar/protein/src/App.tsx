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
import { AminoScreen } from './components/AminoScreen';
import { BladScreen } from './components/BladScreen';
import { HledslaScreen } from './components/HledslaScreen';
import { KannaScreen } from './components/KannaScreen';
import { PeptidScreen } from './components/PeptidScreen';
import { UmbrotScreen } from './components/UmbrotScreen';
import { AEFING_TITLE } from './data/aefing';
import { AMINO_TITLE } from './data/amino';
import { HLEDSLA_TITLE } from './data/hledsla';
import { KANNA_TITLE } from './data/kanna';
import { PEPTID_TITLE } from './data/peptid';
import { UMBROT_TITLE } from './data/umbrot';

export const PROGRESS_KEY = 'protein-progress';

/** The counted sections in the order they build on each other, and the mixed practice last. */
const SECTIONS: readonly SectionCard[] = [
  {
    id: 'aminosyrur',
    tone: 1,
    icon: '🧩',
    title: AMINO_TITLE,
    description: 'Finndu hliðarkeðjuna og sjáðu hvort vatn laðast að henni.',
    Section: AminoScreen,
  },
  {
    id: 'hledsla',
    tone: 2,
    icon: '⚡',
    title: HLEDSLA_TITLE,
    description: 'Breyttu pH, fylgstu með hleðslunni og skildu amínósýrur að með rafdrætti.',
    Section: HledslaScreen,
  },
  {
    id: 'peptid',
    tone: 3,
    icon: '🔗',
    title: PEPTID_TITLE,
    description: 'Finndu peptíðtengin, lestu röðina og reiknaðu mólmassann.',
    Section: PeptidScreen,
  },
  {
    id: 'umbrot',
    tone: 4,
    icon: '🥚',
    title: UMBROT_TITLE,
    description: 'Hvað heldur próteini saman og hvað gerist þegar egg er soðið?',
    Section: UmbrotScreen,
  },
  {
    id: 'aefing',
    tone: 'aefing',
    icon: '🔀',
    title: AEFING_TITLE,
    description: 'Hliðarkeðjur, hleðsla, peptíð og umbrot í blandaðri röð.',
    Section: AefingScreen,
  },
];

/** The parts to take first in EFNA3LÍ05, from the list Siggi approved (2026-12-31). */
const CORE = ['1. Amínósýrur', '2. Hleðsla og pH', '3. Peptíð'];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS, KannaScreen, BladScreen);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Prótein" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Hár, vöðvar, blóðrauði og eggjahvíta eru úr próteinum, löngum keðjum úr aðeins 20 gerðum
            amínósýra.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <KannaCard
                of={sections}
                title={KANNA_TITLE}
                description="Beygðu keðju í vatni og finndu í hvaða lögun hún leitar."
              />
              <SectionCards of={sections} />
              <PaperCard onClick={() => sections.setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju prótein?</h2>
            <p className="text-sm text-amber-700">
              Prótein flytja súrefni, hreyfa vöðva og verjast sýklum. Lögunin ræður því hvað þau
              geta og röð amínósýranna ræður löguninni. Ein röng amínósýra getur valdið sjúkdómi.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf →
            Hendni → Sykrur → Fituefni → <u>Prótein</u>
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
