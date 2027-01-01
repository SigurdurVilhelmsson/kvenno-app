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
import { FjolsykrurScreen } from './components/FjolsykrurScreen';
import { HringurScreen } from './components/HringurScreen';
import { KannaScreen } from './components/KannaScreen';
import { KedjaScreen } from './components/KedjaScreen';
import { TvisykrurScreen } from './components/TvisykrurScreen';
import { AEFING_TITLE } from './data/aefing';
import { FJOLSYKRUR_TITLE } from './data/fjolsykrur';
import { HRINGUR_TITLE } from './data/hringur';
import { KANNA_TITLE } from './data/kanna';
import { KEDJA_TITLE } from './data/kedja';
import { TVISYKRUR_TITLE } from './data/tvisykrur';

export const PROGRESS_KEY = 'sykrur-progress';

/** The counted sections in the order they build on each other, and the mixed practice last. */
const SECTIONS: readonly SectionCard[] = [
  {
    id: 'kedja',
    tone: 1,
    icon: '🔗',
    title: KEDJA_TITLE,
    description: 'Aldósi eða ketósi? Hve mörg kolefni? D eða L? Lestu það úr teikningunni.',
    Section: KedjaScreen,
  },
  {
    id: 'hringur',
    tone: 2,
    icon: '⬡',
    title: HRINGUR_TITLE,
    description: 'Byggðu hring úr keðju og rektu hring aftur til keðjunnar sinnar.',
    Section: HringurScreen,
  },
  {
    id: 'tvisykrur',
    tone: 3,
    icon: '🍬',
    title: TVISYKRUR_TITLE,
    description: 'Nefndu tengið milli tveggja hringa og finndu hvor þeirra getur opnast.',
    Section: TvisykrurScreen,
  },
  {
    id: 'fjolsykrur',
    tone: 4,
    icon: '🌾',
    title: FJOLSYKRUR_TITLE,
    description: 'Lengdu keðjuna og sjáðu hvernig eitt tengi skilur kartöflu frá tré.',
    Section: FjolsykrurScreen,
  },
  {
    id: 'aefing',
    tone: 'aefing',
    icon: '🔀',
    title: AEFING_TITLE,
    description: 'Keðjur, hringir og tengi í blandaðri röð.',
    Section: AefingScreen,
  },
];

/** The parts to take first in EFNA3LÍ05, from the list Siggi approved (2026-12-31). */
const CORE = ['2. Sykrur í hring', '3. Tvísykrur', 'Lestu sykruna'];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS, KannaScreen, BladScreen);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Sykrur" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Sykurmoli, kartafla og trjábolur eru öll úr sams konar hringjum. Tengin á milli þeirra
            ráða muninum.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <KannaCard
                of={sections}
                title={KANNA_TITLE}
                description="Hvað gerir keðja af glúkósa í vatni? Prófaðu hvaða OH-hópur nær til C=O."
              />
              <SectionCards of={sections} />
              <PaperCard onClick={() => sections.setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju sykrur?</h2>
            <p className="text-sm text-amber-700">
              Sykrur eru eldsneyti líkamans og efniviðurinn í plöntum. Þú getur melt sterkju en ekki
              sellulósa, þótt hvort tveggja sé úr glúkósa.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf →
            Hendni → <u>Sykrur</u> → Fituefni → Prótein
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
