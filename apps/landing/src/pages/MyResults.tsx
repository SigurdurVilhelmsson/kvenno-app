import { useCallback, useState } from 'react';

import { Link } from 'react-router-dom';

import { Breadcrumbs } from '@kvenno/shared/components';
import type { BreadcrumbItem } from '@kvenno/shared/components';
import {
  clearResults,
  savedResults,
  type SavedResult,
  type SavedResults,
} from '@kvenno/shared/utils/results';

import { gameHref, gamesOf, yearGamesConfigs, type YearKey } from './GamesHub';

const breadcrumbItems: BreadcrumbItem[] = [
  { label: 'Heim', href: '/' },
  { label: 'Efnafræði', href: '/efnafraedi' },
  { label: 'Mínar niðurstöður' },
];

const YEARS = Object.keys(yearGamesConfigs) as YearKey[];

/** `2027-01-31` as it is written here: `31.1.2027`. */
const dayText = (day: string) => day.split('-').reverse().map(Number).join('.');

const countText = ({ correct, total }: SavedResult) =>
  correct === undefined || total === undefined ? 'Lokið' : `${correct} af ${total} rétt`;

/** The games with a result, each once and under its own year, in the order they are taught. */
function gamesWith(results: SavedResults) {
  return YEARS.map((year) => ({
    year,
    games: gamesOf(year)
      .filter((game) => !game.year || game.year === year)
      .map((game) => ({ title: game.title, sections: results[gameHref(year, game)] }))
      .filter((game) => game.sections !== undefined),
  })).filter(({ games }) => games.length > 0);
}

const BUTTON = 'rounded-xl px-5 py-2.5 font-bold transition-colors pointer-coarse:min-h-11';

/**
 * Everything the student has finished in this browser, on one page to show a teacher, print or
 * save as a PDF. The site has no accounts and stores nothing on a server: the list is read from
 * the browser (`utils/results.ts`), and a name typed here is printed and then forgotten.
 */
export function MyResults() {
  const [results, setResults] = useState(savedResults);
  const [name, setName] = useState('');
  const [asking, setAsking] = useState(false);
  const years = gamesWith(results);
  const focusOnMount = useCallback((button: HTMLButtonElement | null) => button?.focus(), []);

  return (
    <div className="pt-4 pb-8 md:pt-5">
      <Breadcrumbs items={breadcrumbItems} />
      <h1 className="font-heading text-3xl font-bold text-warm-900 md:text-4xl">
        Mínar niðurstöður
      </h1>
      {years.length === 0 ? (
        <p className="mt-2 text-warm-700">
          Hér er ekkert enn. Þegar þú klárar hluta í viðfangsefni bætist niðurstaðan við hér.{' '}
          <Link to="/efnafraedi" className="font-semibold text-kvenno-orange-700 underline">
            Veldu viðfangsefni
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-2 max-w-2xl text-warm-700" data-screen-only>
            Besta niðurstaða þín í hverjum hluta sem þú hefur klárað í þessum vafra. Hún er aðeins
            geymd hér en ekki send neitt. Þú getur sýnt kennaranum síðuna, prentað hana eða vistað
            sem PDF.
          </p>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="w-full max-w-xs text-sm font-semibold text-warm-700">
              Nafn{' '}
              <span className="font-normal" data-screen-only>
                (prentast með en vistast ekki)
              </span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="off"
                className="mt-1 block w-full rounded-lg border border-warm-300 bg-white px-3 py-2 text-base font-normal text-warm-900"
              />
            </label>
            <button
              type="button"
              data-screen-only
              onClick={() => window.print()}
              className={`${BUTTON} bg-kvenno-orange-600 text-white hover:bg-kvenno-orange-700`}
            >
              Prenta
            </button>
          </div>

          {years.map(({ year, games }) => (
            <section key={year} aria-labelledby={`nidurstodur-${year}`} className="mt-8">
              <h2
                id={`nidurstodur-${year}`}
                className="font-heading text-2xl font-bold text-warm-900"
              >
                {yearGamesConfigs[year].breadcrumbLabel}
              </h2>
              {games.map(({ title, sections }) => (
                <div key={title} className="mt-4 break-inside-avoid">
                  <h3 className="text-lg font-bold text-warm-800">{title}</h3>
                  <ul className="mt-1 divide-y divide-warm-200 rounded-card border border-warm-200 bg-white px-4">
                    {Object.entries(sections).map(([section, result]) => (
                      <li key={section} className="flex flex-wrap items-baseline gap-x-4 py-2">
                        <span className="min-w-0 grow basis-52 text-warm-800">{section}</span>
                        <span className="font-semibold text-warm-900">{countText(result)}</span>
                        {result.first !== undefined && (
                          <span className="text-sm text-warm-600">
                            {result.first} í fyrstu tilraun
                          </span>
                        )}
                        <span className="text-sm text-warm-600">{dayText(result.day)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}

          <div className="mt-10 border-t border-warm-200 pt-5" data-screen-only>
            {asking ? (
              <div role="group" aria-label="Eyða listanum" className="space-y-3">
                <p className="text-warm-700">
                  Viltu eyða öllum listanum? Merkin í valmyndum viðfangsefnanna haldast.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      clearResults();
                      setResults({});
                      setAsking(false);
                    }}
                    className={`${BUTTON} border border-warm-400 bg-white text-warm-800 hover:bg-warm-100`}
                  >
                    Já, eyða
                  </button>
                  <button
                    type="button"
                    // The button that had focus is gone, so it moves to the safe choice.
                    ref={focusOnMount}
                    onClick={() => setAsking(false)}
                    className={`${BUTTON} bg-warm-200 text-warm-800 hover:bg-warm-300`}
                  >
                    Hætta við
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAsking(true)}
                className={`${BUTTON} bg-warm-200 text-warm-800 hover:bg-warm-300`}
              >
                Eyða listanum
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
