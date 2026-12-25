import type { Ref } from 'react';

import { Header, MenuCard, MenuProgress, MoreGamesLink } from '@shared/components';

import { LEVELS, questions, type Level } from '../data';
import { BLODRUBEKKUR_TITLE } from '../data/blodrubekkur';
import { MAGNESIUMBEKKUR_TITLE } from '../data/magnesiumbekkur';
import { GameMode, GasLawProgress } from '../types';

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

/**
 * Gaslögmál's menu, in the standard's order: Kanna, where the laws are found, Nærmynd, the
 * three levels as cards that start a practice round, Gasblöndur, the two class labs in the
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
  onMagnesiumbekkur,
  onBlodrubekkur,
  rootRef,
}: MenuScreenProps) {
  const levelsDone = ([1, 2, 3] as const).filter((level) => progress.practice?.[level]).length;
  const hasProgress =
    levelsDone > 0 ||
    progress.kanna === true ||
    progress.blondur !== undefined ||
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
            <p className="text-warm-600 mb-1">
              Lærðu að leysa verkefni um kjörgaslögmálið: PV = nRT
            </p>
            <p className="text-sm text-warm-500 mb-4 phone:mb-3">
              {questions.length} spurningar í boði
            </p>

            <div className="space-y-4 phone:space-y-3">
              {/* Kanna and Nærmynd: the Explore phase, before any level. Nothing is graded. */}
              <MenuCard
                tone="naermynd"
                icon="🔎"
                title="Kanna"
                subtitle="Finndu gaslögmálin í eigin mælingum"
                description="Breyttu rúmmáli, mólfjölda og hitastigi, lestu af þrýstimælinum og finndu reglurnar. Ekkert er metið."
                result={progress.kanna ? 'Lokið' : null}
                data-menu-card="kanna"
                onClick={onKanna}
              />
              <MenuCard
                tone="naermynd"
                icon="🔬"
                title="Nærmynd"
                subtitle="Strokkur með stimpli"
                description="Ýttu, hitaðu og bættu gasi við, og sjáðu hvernig P, V, T og n hanga saman. Ekkert er metið."
                data-menu-card="naermynd"
                onClick={onNaermynd}
              />
              {LEVELS.map(({ level, ...card }) => (
                <MenuCard
                  key={level}
                  tone={level}
                  {...card}
                  result={roundLabel(progress, level)}
                  data-level-card={level}
                  onClick={() => onStart('practice', level)}
                />
              ))}
              <MenuCard
                tone={4}
                icon="🫧"
                title="Gasblöndur og efnahvörf"
                subtitle="Lögmál Daltons og rúmmál lofttegunda í efnahvörfum"
                description="Mólbrot, gas safnað yfir vatni og rúmmál lofttegunda í efnahvörfum. Skýring, blanda til að kanna og átta dæmi úr kennslubókinni."
                result={
                  progress.blondur
                    ? `${progress.blondur.correct} af ${progress.blondur.total} rétt`
                    : null
                }
                data-menu-card="blondur"
                onClick={onBlondur}
              />
              <MenuCard
                tone="tilraun"
                eyebrow="Tilraun"
                icon="🔥"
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
                eyebrow="Tilraun"
                icon="🎈"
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

            {/* Keppnishamur: timed and scored, the one place points live (decision 1 (b)). */}
            <section
              aria-labelledby="gas-keppni-heading"
              className="mt-6 rounded-xl border-2 border-orange-200 bg-white p-4 phone:p-3"
            >
              <h2 id="gas-keppni-heading" className="font-bold text-orange-900">
                ⏱️ Keppnishamur
              </h2>
              <p className="text-sm text-warm-600 mt-1">
                90 sekúndur á spurningu, tímabónus fyrir hraða og vísbendingar í boði.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((level) => {
                  const best = progress.challengeBest?.[level];
                  return (
                    <button
                      key={level}
                      type="button"
                      data-challenge-start={level}
                      aria-label={`Byrja keppni: Stig ${level}`}
                      onClick={() => onStart('challenge', level)}
                      className="rounded-lg bg-kvenno-orange px-3 py-2.5 font-semibold text-white hover:bg-kvenno-orange-600"
                    >
                      Stig {level}
                      {best !== undefined && (
                        <span className="block text-xs font-normal">Met: {best} stig</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {(progress.challengeBestStreak ?? 0) > 0 && (
                <p className="mt-2 text-sm text-warm-600">
                  🔥 Besta röð: {progress.challengeBestStreak}
                </p>
              )}
            </section>

            {/* Progress: which levels are done, and the way to start over. */}
            {hasProgress && (
              <MenuProgress onReset={resetProgress} className="mt-6">
                {levelsDone} af 3 stigum lokið
              </MenuProgress>
            )}

            {/* What the laws say. Below the cards, since Kanna's readings lead up to it. */}
            <div className="bg-purple-50 p-4 sm:p-6 rounded-xl mt-6 border border-purple-200 phone:p-3">
              <h2 className="font-bold text-purple-800 mb-3">Hvað segir PV = nRT?</h2>
              <p className="text-sm text-purple-700 mb-3">
                Gasagnir (sameindir) eru á stöðugri hreyfingu. Þegar þær rekast á veggi ílátsins
                skapa þær <strong>þrýsting</strong>. Þetta tengir saman fjórar stærðir:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-3">
                <div className="bg-white p-2 rounded">
                  <strong className="text-blue-700">P (þrýstingur)</strong> — fleiri og harðari
                  árekstrar = meiri þrýstingur
                </div>
                <div className="bg-white p-2 rounded">
                  <strong className="text-green-700">V (rúmmál)</strong> — minna ílát = fleiri
                  árekstrar
                </div>
                <div className="bg-white p-2 rounded">
                  <strong className="text-red-700">T (hitastig)</strong> — hærra T = hraðari agnir =
                  fleiri og harðari árekstrar
                </div>
                <div className="bg-white p-2 rounded">
                  <strong className="text-amber-700">n (mólfjöldi)</strong> — fleiri agnir = fleiri
                  árekstrar
                </div>
              </div>
              <div className="bg-white p-3 rounded-lg text-center">
                <p className="font-mono text-purple-800 text-lg">PV = nRT</p>
                <p className="text-xs text-purple-600 mt-1">
                  R = 0,08206 L·atm/(mól·K) — tengir einingarnar saman
                </p>
              </div>
              <p className="text-xs text-purple-600 mt-3">
                <strong>Mikilvægt:</strong> T verður alltaf að vera í Kelvin (K = °C + 273). Þetta
                lögmál gildir best fyrir gas við lágan þrýsting og hátt hitastig (kjörgas).
              </p>
            </div>

            {/* Formula reference */}
            <div className="mt-6 bg-warm-50 p-4 rounded-xl">
              <h3 className="font-semibold text-warm-700 mb-2">📐 Lykilformúlur</h3>
              <div className="font-mono text-base md:text-sm space-y-2 text-warm-600">
                <p>
                  <strong>Kjörgaslögmálið:</strong>{' '}
                  <span className="whitespace-nowrap">PV = nRT</span>,{' '}
                  <span className="whitespace-nowrap">R = 0,08206 L·atm/(mól·K)</span>
                </p>
                <p>
                  <strong>Sameinaða gaslögmálið:</strong>{' '}
                  <span className="whitespace-nowrap">P₁V₁/T₁ = P₂V₂/T₂</span>
                </p>
                <p>
                  <strong>Kelvin:</strong> <span className="whitespace-nowrap">K = °C + 273</span>
                </p>
              </div>
              <p className="mt-3 text-xs text-warm-600 pointer-coarse:hidden">
                Lyklaborð: <kbd className="px-1 bg-warm-200 rounded">Enter</kbd> athuga svar ·{' '}
                <kbd className="px-1 bg-warm-200 rounded">H</kbd> vísbending ·{' '}
                <kbd className="px-1 bg-warm-200 rounded">S</kbd> sýna lausn
              </p>
            </div>

            <div className="mt-6 bg-amber-50 p-4 rounded-lg border border-amber-200">
              <h3 className="font-semibold text-amber-800 mb-2">Af hverju gaslögmálin?</h3>
              <p className="text-sm text-amber-700">
                Gaslögmálin útskýra veður, köfunarhættur, hvernig bílvélar virka, og af hverju
                flugvélar eru þrýstijafnaðar. Þau tengja saman þrýsting, hitastig og rúmmál.
              </p>
            </div>
            <div className="mt-3 text-center text-xs text-warm-500">
              <strong>Námsleiðin:</strong> <u>Gaslögmál</u> → Jafnvægisfastinn → Hliðrun jafnvægis →
              Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → Varmafræði
            </div>
            <div className="mt-2 text-center text-xs text-warm-400">Kafli 9 — Efnafræði 2e</div>
            <MoreGamesLink href="/efnafraedi/3-ar/games/" />
          </main>
        </div>
      </div>
    </div>
  );
}
