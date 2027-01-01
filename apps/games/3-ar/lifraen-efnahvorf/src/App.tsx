import { CoreParts, ErrorBoundary, Header, MoreGamesLink } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';
import {
  KannaCard,
  MenuPart,
  SectionCards,
  SectionsDone,
  useSections,
  type SectionCard,
} from '@shared/components/Sections';

import { AlagningScreen } from './components/AlagningScreen';
import { BensenScreen } from './components/BensenScreen';
import { BladScreen } from './components/BladScreen';
import { BlandadScreen } from './components/BlandadScreen';
import { HverGefurScreen } from './components/HverGefurScreen';
import { KannaScreen } from './components/KannaScreen';
import { LeidirScreen } from './components/LeidirScreen';
import { OrvarScreen } from './components/OrvarScreen';
import { RedoxScreen } from './components/RedoxScreen';
import { SkiptiScreen } from './components/SkiptiScreen';
import { StakeindirScreen } from './components/StakeindirScreen';
import { ALAGNING_TITLE } from './data/alagning';
import { BENSEN_TITLE } from './data/bensen';
import { BLANDAD_TITLE } from './data/blandad';
import { HVER_GEFUR_TITLE } from './data/hverGefur';
import { KANNA_TITLE } from './data/kanna';
import { LEIDIR_TITLE } from './data/leidir';
import { ORVAR_TITLE } from './data/orvar';
import { REDOX_TITLE } from './data/redox';
import { SKIPTI_TITLE } from './data/skipti';
import { STAKEINDIR_TITLE } from './data/stakeindir';

export const PROGRESS_KEY = 'lifraen-efnahvorf-progress';

/** The counted sections in the order they build on each other. */
const SECTIONS: readonly SectionCard[] = [
  {
    id: 'hver',
    part: 'rafeindir',
    tone: 1,
    icon: '🧲',
    title: HVER_GEFUR_TITLE,
    description: 'Hver gefur rafeindapar og hver tekur við því? Ótengd pör, π-tengi, plús og δ+.',
    Section: HverGefurScreen,
  },
  {
    id: 'orvar',
    part: 'rafeindir',
    tone: 2,
    icon: '↪️',
    title: ORVAR_TITLE,
    description: 'Teiknaðu hvert rafeindirnar fara og sjáðu hvað örvarnar gera við sameindirnar.',
    Section: OrvarScreen,
  },
  {
    id: 'skipti',
    part: 'hvorfin',
    tone: 3,
    icon: '🔄',
    title: SKIPTI_TITLE,
    description: 'Einn hópur fer og annar kemur: alkóhól, amín, esterar og amíð.',
    Section: SkiptiScreen,
  },
  {
    id: 'leidir',
    part: 'hvorfin',
    tone: 4,
    icon: '🛤️',
    title: LEIDIR_TITLE,
    description: 'Eitt skref eða tvö? Pláss og stöðugleiki katjónar ráða leiðinni.',
    Section: LeidirScreen,
  },
  {
    id: 'bensen',
    part: 'hvorfin',
    tone: 1,
    icon: '🍩',
    title: BENSEN_TITLE,
    description: 'Nýr hópur á hringinn. Hópurinn sem er fyrir ræður hvar sá nýi lendir.',
    Section: BensenScreen,
  },
  {
    id: 'alagning',
    part: 'hvorfin',
    tone: 2,
    icon: '➕',
    title: ALAGNING_TITLE,
    description: 'Tvítengi opnast og sameind bætist við. Finndu regluna um hvert vetnið fer.',
    Section: AlagningScreen,
  },
  {
    id: 'redox',
    part: 'hvorfin',
    tone: 3,
    icon: '🔥',
    title: REDOX_TITLE,
    description: 'Alkóhól, aldehýð, ketón og sýrur. Hve langt gengur hvert hvarf?',
    Section: RedoxScreen,
  },
  {
    id: 'stakeindir',
    part: 'hvorfin',
    tone: 4,
    icon: '⛓️',
    title: STAKEINDIR_TITLE,
    description:
      'Ein stök rafeind kemur af stað keðju. Þannig verða pólýetýlen, PVC og Teflon til.',
    Section: StakeindirScreen,
  },
  {
    id: 'blandad',
    part: 'hvorfin',
    tone: 'aefing',
    icon: '🧩',
    title: BLANDAD_TITLE,
    description: 'Átta hvörf úr öllum hlutunum. Greindu tegundina og finndu svo myndefnið.',
    Section: BlandadScreen,
  },
];

/** The parts to take first in EFNA3LÍ05, from the list Siggi approved (2026-12-31). */
const CORE = [
  '3. Kjarnsækin skiptihvörf',
  '5. Hvörf á bensenhring',
  '6. Álagningarhvörf',
  '7. Oxun og afoxun',
  'Hvað myndast?',
];

function App() {
  const sections = useSections(PROGRESS_KEY, SECTIONS, KannaScreen, BladScreen);
  if (sections.open) return sections.open;
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100">
      <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Lífræn efnahvörf" />
      <main className="mx-auto max-w-3xl p-4 md:p-8 phone:p-3">
        <div className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3">
          <p className="mb-8 text-center text-warm-600 phone:mb-3">
            Lífræn efni hvarfast þegar rafeindapar færist frá einu atómi til annars. Fylgdu parinu.
          </p>

          <CoreParts titles={CORE}>
            <MenuPart id="rafeindir" title="Rafeindir á ferð">
              <KannaCard
                of={sections}
                title={KANNA_TITLE}
                description="Hvaða efni hvarfast saman og hvers vegna? Prófaðu þau tvö og tvö."
              />
              <SectionCards of={sections} part="rafeindir" />
            </MenuPart>
            <MenuPart id="hvorfin" title="Hvörfin">
              <SectionCards of={sections} part="hvorfin" />
              <PaperCard onClick={() => sections.setScreen('blad')} />
            </MenuPart>
          </CoreParts>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:mt-4">
            <h2 className="mb-2 font-semibold text-amber-800">Af hverju lífræn efnahvörf?</h2>
            <p className="text-sm text-amber-700">
              Lyf, plast, ilmefni og sápa eru búin til með því að skipta um hópa á kolefniskeðjum.
              Sömu hvörf gerast í líkamanum þegar hann brýtur niður fitu og prótein.
            </p>
          </div>

          <div className="mt-3 text-center text-xs text-warm-500">
            <strong>Námsleiðin:</strong> Lífræn nafnagift → VSEPR-rúmfræði → <u>Lífræn efnahvörf</u>{' '}
            → Hendni → Sykrur → Fituefni → Prótein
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
