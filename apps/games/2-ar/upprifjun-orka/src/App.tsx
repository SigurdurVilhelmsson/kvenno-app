import { ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import {
  ReviewSection,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
  type SectionProps,
} from '@shared/components/Sections';

import { FINAL_TITLE, FINAL_TOPICS, MID_TITLE, MID_TOPICS } from './data/topics';

export const PROGRESS_KEY = 'upprifjun-orka-progress';

const SECTIONS: readonly SectionCard[] = [
  {
    id: 'aefingaprof',
    tone: 'aefing',
    icon: '🔀',
    title: MID_TITLE,
    description: 'Varmi, nöfn, hvarfhraði, rafeindaskipan og oxun í blandaðri röð. Dæmin eru 12.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={MID_TITLE} topics={MID_TOPICS} />
    ),
  },
  {
    id: 'lokaprof',
    tone: 'aefing',
    icon: '🏁',
    title: FINAL_TITLE,
    description: 'Úr öllu námsefninu: líka Lewis-myndir, lögun og kraftar. Dæmin eru 12.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={FINAL_TITLE} topics={FINAL_TOPICS} />
    ),
  },
];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100">
      <Header variant="game" backHref="/efnafraedi/2-ar/games/" gameTitle="Upprifjun í EFNA2EH05" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Eitt dæmi úr hverju efni, í nýrri röð í hvert sinn. Hafðu blað, reiknivél og lotukerfi
            við höndina.
          </p>

          <div className="space-y-4 phone:space-y-3">
            <SectionCards of={sections} />
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju blönduð dæmi?</h2>
            <p className="text-sm text-amber-700">
              Í prófi stendur ekki hvaða aðferð á við. Hér velur þú hana líka. Í lokin sérðu hvar þú
              getur æft það sem gekk ekki. Skrifaðu útreikningana á blað eins og í prófi, því þar
              gilda þeir til einkunnar.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lögmál Hess → Lífræn nafnagift → Hvarfhraði →
            Rafeindabygging → Oxun og afoxun → Lewis-myndir → VSEPR → Millisameindakraftar →{' '}
            <u>Upprifjun</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">
            Kaflar 4–7, 10, 12 og 20 — Efnafræði 2e
          </div>
          <MoreGamesLink href="/efnafraedi/2-ar/games/" />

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
