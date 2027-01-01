import { CoreParts, ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import {
  KannaCard,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
} from '@shared/components/Sections';

import { BladScreen } from './components/BladScreen';
import { HandhverfurScreen } from './components/HandhverfurScreen';
import { HoparScreen } from './components/HoparScreen';
import { KannaScreen } from './components/KannaScreen';
import { MidjurScreen } from './components/MidjurScreen';
import { HANDHVERFUR_TITLE } from './data/handhverfur';
import { HOPAR_TITLE } from './data/hopar';
import { KANNA_TITLE } from './data/kanna';
import { MIDJUR_TITLE } from './data/midjur';

export const PROGRESS_KEY = 'hendni-progress';

/** The counted sections in the order they build on each other. */
const SECTIONS: readonly SectionCard[] = [
  {
    id: 'hopar',
    tone: 1,
    icon: '🧩',
    title: HOPAR_TITLE,
    description: 'Hvenær eru tveir hópar eins? Berðu þá saman út á enda, í keðju og í hring.',
    Section: HoparScreen,
  },
  {
    id: 'midjur',
    tone: 2,
    icon: '⭐',
    title: MIDJUR_TITLE,
    description: 'Merktu hverja hendnimiðju, í grindarmyndum og í teikningum af sykrum.',
    Section: MidjurScreen,
  },
  {
    id: 'handhverfur',
    tone: 3,
    icon: '🧤',
    title: HANDHVERFUR_TITLE,
    description: 'Sama sameindin í annarri stöðu eða spegilmynd hennar? Og hverju breytir það?',
    Section: HandhverfurScreen,
  },
];

/** The parts to take first in EFNA3LÍ05, from the list Siggi approved (2026-12-31). */
const CORE = ['2. Hendnimiðjur', '3. Handhverfur'];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS, KannaScreen, BladScreen);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Hendni" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Hægri og vinstri hönd eru eins en samt ólíkar. Sumar sameindir eru þannig líka.
          </p>

          <CoreParts titles={CORE}>
            <div className="space-y-4 phone:space-y-3">
              <KannaCard
                of={sections}
                title={KANNA_TITLE}
                description="Snúðu spegilmynd sameindar og reyndu að láta þær falla saman."
              />
              <SectionCards of={sections} />
              <PaperCard onClick={() => sections.setScreen('blad')} />
            </div>
          </CoreParts>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju hendni?</h2>
            <p className="text-sm text-amber-700">
              Amínósýrur og sykrur í líkamanum eru nær allar aðeins til sem önnur handhverfan. Þess
              vegna skiptir máli hvor handhverfan er í lyfi.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf →{' '}
            <u>Hendni</u> → Sykrur → Fituefni → Prótein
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
