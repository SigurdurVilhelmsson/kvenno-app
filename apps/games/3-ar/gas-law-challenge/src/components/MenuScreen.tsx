import type { Ref } from 'react';

import {
  CoreParts,
  Header,
  InfoBox,
  MenuCard,
  MenuProgress,
  MoreGamesLink,
  Unbroken,
} from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';

import { LEVELS, levelTitle, type Level } from '../data';
import { BLODRUBEKKUR_TITLE } from '../data/blodrubekkur';
import { MAGNESIUMBEKKUR_TITLE } from '../data/magnesiumbekkur';
import { GAS_LAW_INFO, GameMode, GasLawProgress } from '../types';

interface MenuScreenProps {
  progress: GasLawProgress;
  resetProgress: () => void;
  /** Starts a mode on a level: a level card starts practice, Keppnishamur its own buttons. */
  onStart: (mode: GameMode, level: Level) => void;
  /** Opens Kanna, where the laws are found in the student's own readings. */
  onKanna: () => void;
  /** Opens Nærmynd, the cylinder of molecules. */
  onNaermynd: () => void;
  /** Opens Gasblöndur og efnahvörf: Dalton's law and gas stoichiometry. */
  onBlondur: () => void;
  onBlad: () => void;
  /** Opens Magnesíumtilraunin, the bench of the class lab Tilraun 1. */
  onMagnesiumbekkur: () => void;
  /** Opens Blöðrutilraunin, the bench of the class lab Tilraun 3. */
  onBlodrubekkur: () => void;
  /** The screen's root, for App's screen-swap anchoring. */
  rootRef?: Ref<HTMLDivElement>;
}

/** A level's best practice round as `N af M rétt`, or null before one is finished. */
function roundLabel(progress: GasLawProgress, level: Level): string | null {
  const result = progress.practice?.[level];
  return result ? `${result.correct} af ${result.total} rétt` : null;
}

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = [
  '1. Kjörgaslögmálið',
  '2. Boyle, Charles og Gay-Lussac',
  '4. Gasblöndur og efnahvörf',
];

/**
 * Gaslögmál's menu, in the standard's order: Kanna, where the laws are found, Nærmynd, the
 * three levels as cards that start a practice round, Gasblöndur (part 4), the two class labs in the
 * order the class does them (Magnesíumtilraunin, Tilraun 1, and Blöðrutilraunin, Tilraun 3;
 * 2026-12-24), then Keppnishamur, the progress line and the teaching box, which stood before
 * the cards until 2026-12-25 and so gave Kanna's laws away. A level used to be chosen first and
 * started from a mode button further down.
 */
export function MenuScreen({
  progress,
  resetProgress,
  onStart,
  onKanna,
  onNaermynd,
  onBlondur,
  onBlad,
  onMagnesiumbekkur,
  onBlodrubekkur,
  rootRef,
}: MenuScreenProps) {
  const partsDone =
    LEVELS.filter(({ level }) => progress.practice?.[level]).length + (progress.blondur ? 1 : 0);
  const hasProgress =
    partsDone > 0 ||
    progress.kanna === true ||
    progress.magnesiumbekkur !== undefined ||
    progress.blodrubekkur !== undefined ||
    Object.keys(progress.challengeBest ?? {}).length > 0 ||
    (progress.challengeBestStreak ?? 0) > 0;
  return (
    <div ref={rootRef}>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
        <Header variant="game" backHref="/efnafraedi/3-ar/games/" gameTitle="Gaslögmál" />
        <div className="min-h-screen p-4 md:p-8 phone:p-3">
          <main className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-6 md:p-8 phone:p-3">
            <p className="text-warm-600 mb-4 phone:mb-3">
              Finndu hvernig þrýstingur, rúmmál, hitastig og mólfjöldi gass tengjast og reiknaðu með
              kjörgaslögmálinu, PV = nRT.
            </p>

            <CoreParts titles={CORE}>
              <div className="space-y-4 phone:space-y-3">
                {/* Kanna and Nærmynd: the Explore phase, before any part. Nothing is graded. */}
                <MenuCard
                  tone="kanna"
                  title="Kanna"
                  subtitle="Finndu gaslögmálin í eigin mælingum"
                  description="Breyttu rúmmáli, mólfjölda og hitastigi, lestu af þrýstimælinum og finndu reglurnar. Ekkert er metið."
                  result={progress.kanna ? 'Lokið' : null}
                  data-menu-card="kanna"
                  onClick={onKanna}
                />
                <MenuCard
                  tone="naermynd"
                  title="Nærmynd"
                  subtitle="Strokkur með stimpli"
                  description="Ýttu á stimpilinn, hitaðu gasið og bættu gasi við og sjáðu hvernig P, V, T og n hanga saman. Ekkert er metið."
                  data-menu-card="naermynd"
                  onClick={onNaermynd}
                />
                {LEVELS.map(({ level, icon, subtitle, description }) => (
                  <MenuCard
                    key={level}
                    tone={level}
                    icon={icon}
                    title={levelTitle(level)}
                    subtitle={subtitle}
                    description={description}
                    result={roundLabel(progress, level)}
                    data-level-card={level}
                    onClick={() => onStart('practice', level)}
                  />
                ))}
                <MenuCard
                  tone={4}
                  icon="🫧"
                  title="4. Gasblöndur og efnahvörf"
                  subtitle="Lögmál Daltons og rúmmál lofttegunda í efnahvörfum"
                  description="Mólhlutfall, gas sem er safnað yfir vatni og rúmmál lofttegunda í efnahvörfum. Skýring, blanda til að kanna og átta dæmi úr kennslubókinni."
                  result={
                    progress.blondur
                      ? `${progress.blondur.correct} af ${progress.blondur.total} rétt`
                      : null
                  }
                  data-menu-card="blondur"
                  onClick={onBlondur}
                />
                <PaperCard onClick={onBlad} />
                <MenuCard
                  tone="tilraun"
                  title={MAGNESIUMBEKKUR_TITLE}
                  subtitle="Verkleg æfing: Upprifjun með athugunum"
                  description="Æfðu þig fyrir tilraunina: magnesíum brennt í gasloga og leyst í saltsýru. Efnajöfnur, oxun og afoxun, mólstyrkur og þynning."
                  result={
                    progress.magnesiumbekkur
                      ? `${progress.magnesiumbekkur.correct} af ${progress.magnesiumbekkur.total} rétt`
                      : null
                  }
                  data-menu-card="magnesiumbekkur"
                  onClick={onMagnesiumbekkur}
                />
                <MenuCard
                  tone="tilraun"
                  title={BLODRUBEKKUR_TITLE}
                  subtitle="Verkleg æfing: Hlutleysing sýru með gasmyndun"
                  description="Æfðu þig fyrir tilraunina: matarsódi í edik, blaðra á stútinn og CO₂ talið með kjörgaslögmálinu."
                  result={
                    progress.blodrubekkur
                      ? `${progress.blodrubekkur.correct} af ${progress.blodrubekkur.total} rétt`
                      : null
                  }
                  data-menu-card="blodrubekkur"
                  onClick={onBlodrubekkur}
                />
              </div>
            </CoreParts>

            {/* Keppnishamur: timed and scored, the one place points live (decision 1 (b)). */}
            <section
              aria-labelledby="gas-keppni-heading"
              className="mt-6 rounded-xl border-2 border-orange-200 bg-white p-4 phone:p-3"
            >
              <h2 id="gas-keppni-heading" className="font-bold text-orange-900">
                ⏱️ Keppnishamur
              </h2>
              <p className="text-sm text-warm-600 mt-1">
                90 sekúndur á spurningu og aukastig fyrir hraða. Vísbendingar kosta ekkert.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {LEVELS.map(({ level, name }) => {
                  const best = progress.challengeBest?.[level];
                  return (
                    <button
                      key={level}
                      type="button"
                      data-challenge-start={level}
                      aria-label={`Byrja keppni: ${name}`}
                      onClick={() => onStart('challenge', level)}
                      className="rounded-lg bg-kvenno-orange-600 px-3 py-2.5 font-semibold text-white hover:bg-kvenno-orange-700"
                    >
                      {name}
                      {best !== undefined && (
                        <span className="block text-xs font-normal">Met: {best} stig</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {(progress.challengeBestStreak ?? 0) > 0 && (
                <p className="mt-2 text-sm text-warm-600">
                  🔥 Flest rétt í röð: {progress.challengeBestStreak}
                </p>
              )}
            </section>

            {/* Progress: which parts are done, and the way to start over. */}
            {hasProgress && (
              <MenuProgress onReset={resetProgress} className="mt-6">
                {partsDone} af 4 hlutum lokið
              </MenuProgress>
            )}

            {/* What the laws say. Below the cards, since Kanna's readings lead up to it. */}
            <InfoBox heading="Hvað segir PV = nRT?" level={2} className="mt-6">
              <p>
                Sameindir gass eru á stöðugri hreyfingu og rekast á veggi ílátsins. Árekstrarnir
                valda <strong>þrýstingnum, P</strong>. Hann hækkar þegar:
              </p>
              <ul className="my-2 list-disc space-y-1 pl-5">
                <li>
                  <strong>rúmmálið, V,</strong> minnkar: sameindirnar þjappast saman og rekast oftar
                  á veggina
                </li>
                <li>
                  <strong>hitastigið, T,</strong> hækkar: sameindirnar fara hraðar og rekast oftar
                  og fastar á veggina
                </li>
                <li>
                  <strong>mólfjöldinn, n,</strong> eykst: fleiri sameindir rekast á veggina
                </li>
              </ul>
              <p>Lögmálið gildir best við lágan þrýsting og hátt hitastig.</p>
            </InfoBox>
            <InfoBox kind="remember" className="mt-3">
              T er alltaf í kelvinum: <Unbroken text="{K = °C + 273}" />. Hitastig í °C er táknað
              með litlu t. Gasfastinn er <Unbroken text="{R = 0,08206 L·atm/(mól·K)}" />, svo P þarf
              að vera í atm og V í L.
            </InfoBox>

            {/* Every law of the game by its name */}
            <InfoBox heading="Formúlurnar" level={2} className="mt-3">
              <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                {Object.values(GAS_LAW_INFO).map((law) => (
                  <div key={law.id} className="flex flex-wrap gap-x-2">
                    <dt>{law.nameIs}:</dt>
                    <dd className="whitespace-nowrap font-mono">{law.formula}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-warm-600 pointer-coarse:hidden">
                Lyklaborð: <kbd className="px-1 bg-warm-200 rounded">Enter</kbd> athuga svar ·{' '}
                <kbd className="px-1 bg-warm-200 rounded">H</kbd> vísbending ·{' '}
                <kbd className="px-1 bg-warm-200 rounded">S</kbd> sýna lausn
              </p>
            </InfoBox>

            <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
              <h2 className="font-semibold text-amber-800 mb-2">Af hverju gaslögmálin?</h2>
              <p className="text-sm text-amber-700">
                Gaslögmálin skýra veðrið, hættur við köfun, hvernig bílvélar vinna og hvers vegna
                þrýstingi er haldið uppi í farþegarými flugvéla.
              </p>
            </div>
            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> <u>Gaslögmál</u> → Jafnvægisfastinn → Hliðrun jafnvægis →
              Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Gibbs-orka
            </div>
            <div className="mt-2 text-center text-xs text-warm-500">Kafli 9 — Efnafræði 2e</div>
            <MoreGamesLink href="/efnafraedi/3-ar/games/" />
          </main>
        </div>
      </div>
    </div>
  );
}
