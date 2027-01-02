import { ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import {
  ReviewSection,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
  type SectionProps,
} from '@shared/components/Sections';

import {
  FINAL_TITLE,
  FINAL_TOPICS,
  FIRST_TITLE,
  FIRST_TOPICS,
  SECOND_TITLE,
  SECOND_TOPICS,
} from './data/topics';

export const PROGRESS_KEY = 'upprifjun-efni-progress';

const SECTIONS: readonly SectionCard[] = [
  {
    id: 'timaverkefni1',
    tone: 'aefing',
    icon: '📏',
    title: FIRST_TITLE,
    description: 'Einingar, eðlismassi, markverðir stafir og hitastig. Dæmin eru 6.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={FIRST_TITLE} topics={FIRST_TOPICS} />
    ),
  },
  {
    id: 'timaverkefni2',
    tone: 'aefing',
    icon: '⚛️',
    title: SECOND_TITLE,
    description: 'Atóm, lotukerfið, rafeindaskipan, heiti og formúlur. Dæmin eru 9.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={SECOND_TITLE} topics={SECOND_TOPICS} />
    ),
  },
  {
    id: 'lokaprof',
    tone: 'aefing',
    icon: '🏁',
    title: FINAL_TITLE,
    description: 'Úr öllu námsefninu, líka ensk heiti. Dæmin eru 14.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={FINAL_TITLE} topics={FINAL_TOPICS} />
    ),
  },
];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/1-ar/games/" gameTitle="Upprifjun í EFNA2AT02" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Eitt dæmi úr hverju efni, í nýrri röð í hvert sinn. Hafðu blað, reiknivél, lotukerfi og
            jónatöflu við höndina.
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
            <strong>Námsleiðin:</strong> Einingagreining → Lotukerfið → Nafnakerfið →{' '}
            <u>Upprifjun</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">
            Kaflar 1, 2 og 6 — Efnafræði 2e
          </div>
          <MoreGamesLink href="/efnafraedi/1-ar/games/" />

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
