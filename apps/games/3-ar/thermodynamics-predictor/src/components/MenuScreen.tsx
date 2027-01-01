import { CoreParts, MenuCard, MenuProgress, MoreGamesLink } from '@shared/components';
import type { MenuCardTone } from '@shared/components';
import { PaperCard } from '@shared/components/PaperTasks';

import { ITEMS as SIGN_ITEMS, TITLE as SIGN_TITLE } from '../data/formerki';
import { TITLE } from '../data/sjalfgengi';
import {
  DIFFICULTIES,
  GIBBS_K_TITLE,
  LEVEL,
  levelTitle,
  TEMPERATURE_TITLE,
  type ThermoProgress,
} from '../levels';
import type { Difficulty } from '../types';

/**
 * The menu: what the game is for, then the cards in teaching order ("Gerist það af sjálfu sér?",
 * Formerki ΔS, ΔG° og hitastig, the four parts), Keppnishamur with a button per level, and the
 * reading under them, which opens with what ΔG = ΔH − TΔS says: the first card is where it is
 * found. A level's card starts its round and shows the best count; Keppnishamur shows its best
 * run, the one place points live (mobile-pass decision 1 (b)).
 */

/** Where a card or a Keppnishamur button leads. */
export type MenuTarget =
  | { name: 'sjalfgengi' }
  | { name: 'discover' }
  | { name: 'formerki' }
  | { name: 'gibbsK' }
  | { name: 'blad' }
  | { name: 'learning' | 'challenge'; level: Difficulty };

/** The mark on the card or button that opens a screen, which the way back focuses. */
export const startKey = (target: MenuTarget): string =>
  'level' in target ? `${target.name}-${target.level}` : target.name;

interface Props {
  progress: ThermoProgress;
  onOpen: (target: MenuTarget) => void;
  onReset: () => void;
}

const count = (result?: { correct: number; total: number }): string | null =>
  result ? `${result.correct} af ${result.total} rétt` : null;

/** The core parts in EFNA3JL05, which Siggi approved on 2027-01-01. */
const CORE = ['Formerki ΔS', '1. Reikna ΔG°', '4. ΔG° og K'];

export function MenuScreen({ progress, onOpen, onReset }: Props) {
  const partsDone =
    DIFFICULTIES.filter((level) => progress.practice?.[level]).length + (progress.gibbsK ? 1 : 0);
  const hasProgress =
    partsDone > 0 ||
    progress.sjalfgengi === true ||
    progress.entropySign !== undefined ||
    Object.keys(progress.challengeBest ?? {}).length > 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div
        className="rounded-2xl bg-white p-4 shadow-2xl sm:p-6 md:p-8 phone:p-3"
        id="game-content"
      >
        <p className="mb-4 text-warm-600 phone:mb-3">
          Finndu hvort efnahvarf er sjálfgengt og hvaða áhrif hitastigið hefur.
        </p>

        <CoreParts titles={CORE}>
          <div className="space-y-4 phone:space-y-3">
            {/* Where ΔG comes from, before the formula is used. Nothing in it is graded. */}
            <MenuCard
              tone="kanna"
              title={TITLE}
              subtitle="Finndu regluna á bak við ΔG"
              description="Byrjaðu hér: sex ferli, fjórar eindir í tveimur kössum og ís í þremur herbergjum. Ekkert er metið."
              result={progress.sjalfgengi ? 'Lokið' : null}
              data-mode-start="sjalfgengi"
              onClick={() => onOpen({ name: 'sjalfgengi' })}
            />
            {/* The sign of ΔS from the equation, before any card gives ΔS° as a number. */}
            <MenuCard
              tone="aefing"
              icon="💨"
              title={SIGN_TITLE}
              subtitle="Lestu óreiðubreytinguna úr jöfnunni"
              description={`Teldu mólin af gasi og spáðu. Stutt skýring og ${SIGN_ITEMS.length} jöfnur.`}
              result={count(progress.entropySign)}
              data-mode-start="formerki"
              onClick={() => onOpen({ name: 'formerki' })}
            />
            {/* The temperature on a slider, right before the parts that calculate ΔG° (Siggi,
              2026-12-28). Nothing in it is graded. */}
            <MenuCard
              tone="kanna"
              title={TEMPERATURE_TITLE}
              subtitle="Stilltu hitann með sleða og fylgstu með grafinu"
              description="Finndu hvar hvarfið hættir að vera sjálfgengt. Ekkert er metið."
              data-mode-start="discover"
              onClick={() => onOpen({ name: 'discover' })}
            />
            {DIFFICULTIES.map((level) => (
              <MenuCard
                key={level}
                tone={LEVEL[level].number as MenuCardTone}
                icon={LEVEL[level].icon}
                title={levelTitle(level)}
                subtitle={LEVEL[level].subtitle}
                description="Hvert dæmi hlutans einu sinni. Ótakmarkaður tími og lausn skref fyrir skref."
                result={count(progress.practice?.[level])}
                data-mode-start={`learning-${level}`}
                onClick={() => onOpen({ name: 'learning', level })}
              />
            ))}
            <MenuCard
              tone={4}
              icon="⚖️"
              title={GIBBS_K_TITLE}
              subtitle="Hversu langt gengur hvarfið?"
              description="ΔG° = −RT ln K: skýring, sleði og sjö dæmi."
              result={count(progress.gibbsK)}
              data-mode-start="gibbsK"
              onClick={() => onOpen({ name: 'gibbsK' })}
            />
            <PaperCard onClick={() => onOpen({ name: 'blad' })} />
          </div>
        </CoreParts>

        {/* Keppnishamur: timed and scored, the one place points live (decision 1 (b)). */}
        <section
          aria-labelledby="thermo-keppni-heading"
          className="mt-6 rounded-xl border-2 border-orange-200 bg-white p-4 phone:p-3"
        >
          <h2 id="thermo-keppni-heading" className="font-bold text-orange-900">
            ⚡ Keppnishamur
          </h2>
          <p className="mt-1 text-sm text-warm-600">90 sekúndur á dæmi, með stigagjöf.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {DIFFICULTIES.map((level) => {
              const best = progress.challengeBest?.[level];
              return (
                <button
                  key={level}
                  type="button"
                  data-mode-start={`challenge-${level}`}
                  aria-label={`Byrja keppni: ${LEVEL[level].name}`}
                  onClick={() => onOpen({ name: 'challenge', level })}
                  className="rounded-lg bg-kvenno-orange-600 px-3 py-2.5 font-semibold text-white hover:bg-kvenno-orange-700"
                >
                  {LEVEL[level].name}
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
          <MenuProgress onReset={onReset} className="mt-6">
            {partsDone} af 4 hlutum lokið
          </MenuProgress>
        )}

        <div className="mt-6 space-y-4 rounded-lg bg-blue-50 p-4 sm:p-6 phone:space-y-3 phone:p-3">
          <h2 className="text-xl font-bold text-blue-800">
            Hvað segir <span className="whitespace-nowrap">ΔG = ΔH − TΔS?</span>
          </h2>

          <p className="text-sm text-blue-700">
            Hvarf er <strong>sjálfgengt</strong> ef það gerist af sjálfu sér, án þess að nokkur
            hjálpi til. Tvennt ræður því, varminn og óreiðan:
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg bg-white p-3">
              <strong className="text-amber-800">ΔH (vermibreyting)</strong>
              <p className="mt-1 text-sm text-warm-700">
                Varminn sem hvarfið losar eykur óreiðu umhverfisins → ΔH &lt; 0 er hagstætt.
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <strong className="text-violet-800">ΔS (óreiðubreyting)</strong>
              <p className="mt-1 text-sm text-warm-700">
                Óreiða kerfisins vex þegar eindir þess dreifast → ΔS &gt; 0 er hagstætt.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 bg-white p-4">
            <p className="mb-2 text-sm text-blue-800">
              <strong>Gibbs</strong> sameinaði hvort tveggja í eina jöfnu:
            </p>
            <p className="text-center font-mono text-lg text-blue-900">ΔG = ΔH − TΔS</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-blue-800">
              <li>
                ΔG &lt; 0: hvarfið er <strong>sjálfgengt</strong>
              </li>
              <li>
                ΔG &gt; 0: hvarfið er <strong>ekki sjálfgengt</strong>, en bakhvarfið er það
              </li>
              <li>
                ΔG = 0: kerfið er í <strong>jafnvægi</strong>
              </li>
            </ul>
            <p className="mt-2 text-sm text-blue-800">
              ΔG° með hring á við staðalaðstæður: gas við 1 bar og leyst efni í 1 M. Það er reiknað
              í hlutum 1 til 3.
            </p>
          </div>

          <div className="rounded-lg border border-blue-200 bg-white p-4 text-sm text-blue-800 phone:p-3">
            <strong>Hlutverk hitastigsins:</strong> T margfaldar ΔS, svo óreiðan vegur þyngra eftir
            því sem hitastigið hækkar. Við lágt hitastig ræður ΔH mestu. Þess vegna eru sum hvörf
            aðeins sjálfgeng við lágt hitastig og önnur aðeins við hátt.
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-warm-50 p-4">
          <h2 className="mb-2 font-semibold text-warm-700">📐 Helstu formúlur</h2>
          <div className="space-y-2 font-mono text-base text-warm-600 md:text-sm">
            <p>
              <strong>Gibbs:</strong> <span className="whitespace-nowrap">ΔG° = ΔH° − TΔS°</span>
            </p>
            <p>
              <strong>Umbreytingarhitastig:</strong>{' '}
              <span className="whitespace-nowrap">T = ΔH° / ΔS°</span>
            </p>
            <p>
              <strong>ΔG° og K:</strong> <span className="whitespace-nowrap">ΔG° = −RT ln K</span>,{' '}
              <span className="whitespace-nowrap">R = 8,314 J/(mól·K)</span>
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 phone:p-3">
          <h2 className="mb-2 font-semibold text-amber-800">Af hverju varmafræði?</h2>
          <p className="text-sm text-amber-700">
            ΔG segir hvort efnahvarf getur gerst af sjálfu sér, ekki bara hvort það losar varma. Það
            skýrir af hverju ís bráðnar, af hverju salt leysist upp í vatni og hvernig lífverur nýta
            orku.
          </p>
        </div>
        <div className="mt-3 text-center text-xs text-warm-500">
          <strong>Námsleiðin:</strong> Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis →
          Sýrufastinn → Stuðpúðar → pH Títrun → Leysnijafnvægi → <u>Gibbs-orka</u>
        </div>
        <div className="mt-2 text-center text-xs text-warm-500">Kafli 16 — Efnafræði 2e</div>
        <MoreGamesLink href="/efnafraedi/3-ar/games/" />
      </div>
    </div>
  );
}
