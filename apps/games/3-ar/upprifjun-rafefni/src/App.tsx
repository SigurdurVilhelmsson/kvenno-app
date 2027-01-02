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
  ELECTRO_TITLE,
  ELECTRO_TOPICS,
  NUCLEAR_TITLE,
  NUCLEAR_TOPICS,
  PERIODIC_TITLE,
  PERIODIC_TOPICS,
} from './data/topics';

export const PROGRESS_KEY = 'upprifjun-rafefni-progress';

const SECTIONS: readonly SectionCard[] = [
  {
    id: 'eiginleikar',
    tone: 'aefing',
    icon: '🔀',
    title: PERIODIC_TITLE,
    description: 'Rafeindaskipan, kjarnhleðsla, stærð, jónunarorka og oxíð. Dæmin eru 8.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={PERIODIC_TITLE} topics={PERIODIC_TOPICS} />
    ),
  },
  {
    id: 'rafefnafraedi',
    tone: 'aefing',
    icon: '🔋',
    title: ELECTRO_TITLE,
    description: 'Stilling, galvaníker, Nernst, tæring, rafhlöður og rafgreining. Dæmin eru 11.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={ELECTRO_TITLE} topics={ELECTRO_TOPICS} />
    ),
  },
  {
    id: 'kjarnar',
    tone: 'aefing',
    icon: '☢️',
    title: NUCLEAR_TITLE,
    description: 'Kjarnajöfnur, helmingunartími, aldur og bindiorka. Dæmin eru 10.',
    Section: (props: SectionProps) => (
      <ReviewSection {...props} title={NUCLEAR_TITLE} topics={NUCLEAR_TOPICS} />
    ),
  },
];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Upprifjun í EFNA3RL05" />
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
            <strong>Námsleiðin:</strong> Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun
            → Galvaníker → Rafgreining → Kjarnahvörf → Helmingunartími → Kjarnorka →{' '}
            <u>Upprifjun</u>
          </div>
          <div className="mt-2 text-center text-xs text-warm-500">
            Kaflar 6, 17 og 21 — Efnafræði 2e
          </div>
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
