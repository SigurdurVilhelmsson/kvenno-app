import { Link } from 'react-router-dom';

import { Breadcrumbs } from '@kvenno/shared/components';
import type { BreadcrumbItem } from '@kvenno/shared/components';

import { YearPicture } from '../pictures';
import { gameHref, yearGamesConfigs, type GameCard, type YearKey } from './GamesHub';

const breadcrumbItems: BreadcrumbItem[] = [{ label: 'Heim', href: '/' }, { label: 'Efnafræði' }];

const YEARS = Object.keys(yearGamesConfigs) as YearKey[];

/** A year's games by name, each a way straight into the game. */
function NameList({ year, games }: { year: YearKey; games: GameCard[] }) {
  return (
    <ol className="grid grid-cols-2 gap-x-4 max-[374px]:gap-x-3 md:grid-cols-1">
      {games.map((game) => (
        <li key={game.slug}>
          <a
            href={gameHref(year, game)}
            className="flex min-h-8 pointer-coarse:min-h-11 items-center wrap-anywhere text-[0.9375rem] max-[374px]:text-[0.8125rem] leading-tight text-warm-800 no-underline underline-offset-4 decoration-2 hover:text-kvenno-orange-700 hover:underline"
          >
            {game.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ChemistryHub() {
  return (
    <div className="pt-4 md:pt-5">
      <Breadcrumbs items={breadcrumbItems} />
      <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900">Efnafræði</h1>
      <p className="mt-1 mb-6 text-warm-600">Veldu ár eða farðu beint í viðfangsefni.</p>

      <div className="grid gap-x-6 gap-y-8 md:grid-cols-3">
        {YEARS.map((year) => {
          const { courses, games, breadcrumbLabel } = yearGamesConfigs[year];
          return (
            <section key={year} aria-labelledby={`ar-${year}`}>
              <Link
                to={`/efnafraedi/${year}`}
                className="group flex items-center gap-4 rounded-card no-underline outline-offset-4 md:block"
              >
                <span className="block w-1/2 shrink-0 overflow-hidden rounded-card md:w-full">
                  <YearPicture
                    year={year}
                    className="w-full transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03]"
                  />
                </span>
                <h2
                  id={`ar-${year}`}
                  className="font-heading text-2xl md:mt-3 font-bold text-warm-900 group-hover:text-kvenno-orange-700 group-hover:underline underline-offset-4 decoration-2"
                >
                  {breadcrumbLabel}
                </h2>
              </Link>
              {courses ? (
                courses.map((course) => (
                  <div key={course.code} className="mt-2 not-first-of-type:mt-4">
                    <h3 className="mb-0.5 text-sm font-semibold text-warm-600">{course.name}</h3>
                    <NameList year={year} games={course.games} />
                  </div>
                ))
              ) : (
                <div className="mt-2">
                  <NameList year={year} games={games} />
                </div>
              )}
            </section>
          );
        })}
      </div>

      <p className="mt-10 border-t border-warm-200 pt-5">
        <Link
          to="/efnafraedi/nidurstodur"
          className="inline-flex items-center font-semibold text-kvenno-orange-700 underline underline-offset-4 pointer-coarse:min-h-11"
        >
          Mínar niðurstöður
        </Link>
      </p>
      <p className="mt-3 text-warm-600">
        Fleiri viðfangsefni fyrir valáfanga og efni fyrir F-bekki eru í vinnslu.
      </p>
    </div>
  );
}
