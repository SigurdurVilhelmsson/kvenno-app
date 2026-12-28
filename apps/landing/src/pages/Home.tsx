import { Link } from 'react-router-dom';

import { ARASAAC_CREDIT, ISLENSKUBRAUT_CARDS } from '../config/islenskubraut';
import { YearPicture } from '../pictures';
import { gamesOf, yearGamesConfigs, type YearKey } from './GamesHub';

/** What each year is about, in a line under its picture. */
const YEARS: { year: YearKey; about: string }[] = [
  { year: '1-ar', about: 'Atóm og tengi, mól og efnahvörf' },
  { year: '2-ar', about: 'Orka, hraði og bygging sameinda' },
  { year: '3-ar', about: 'Gas, jafnvægi, sýrur og basar' },
];

export function Home() {
  return (
    <div className="pt-6 md:pt-8">
      <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900">
        Hvað ætlar þú að æfa?
      </h1>
      <p className="mt-1 text-warm-600 md:text-lg">
        Viðfangsefni í efnafræði, orð og myndir í íslensku.
      </p>

      <section aria-labelledby="efnafraedi" className="mt-6 md:mt-7">
        <SectionTitle id="efnafraedi" title="Efnafræði">
          <Link to="/efnafraedi" className={ALL}>
            Öll viðfangsefni
          </Link>
        </SectionTitle>
        <div className="grid gap-x-4 gap-y-4 sm:grid-cols-3 md:gap-x-6">
          {YEARS.map(({ year, about }) => (
            <Link
              key={year}
              to={`/efnafraedi/${year}`}
              className="group flex gap-3.5 rounded-card sm:block no-underline text-warm-800 outline-offset-4"
            >
              <span className="block w-1/2 shrink-0 self-start overflow-hidden rounded-card sm:w-full">
                <YearPicture
                  year={year}
                  className="w-full transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03]"
                />
              </span>
              <span className="block min-w-0 sm:pt-3">
                <h3 className="font-heading text-xl md:text-2xl font-bold text-warm-900 group-hover:text-kvenno-orange-700 group-hover:underline underline-offset-4 decoration-2">
                  {yearGamesConfigs[year].breadcrumbLabel}
                </h3>
                <span className="block text-[0.9375rem] md:text-base leading-snug text-warm-600">
                  {about}
                  <span className="block whitespace-nowrap">
                    {gamesOf(year).length} viðfangsefni
                  </span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="islenskubraut" className="mt-8 md:mt-9">
        <SectionTitle id="islenskubraut" title="Íslenskubraut">
          <a href="/islenskubraut/" className={ALL}>
            Öll spjöld
          </a>
        </SectionTitle>
        <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:gap-x-4 lg:grid-cols-7">
          {ISLENSKUBRAUT_CARDS.map((card) => (
            <a
              key={card.id}
              href={`/islenskubraut/spjald/${card.id}`}
              className="group block rounded-card no-underline outline-offset-4"
            >
              <span
                className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-card"
                style={{ backgroundColor: card.ground }}
              >
                <img
                  src={`/islenskubraut/myndir/${card.picture}.png`}
                  alt=""
                  className="h-[78%] w-auto transition-transform duration-300 ease-out motion-safe:group-hover:scale-105"
                />
              </span>
              <h3 className="mt-1.5 text-[0.8125rem] sm:text-[0.9375rem] leading-tight font-semibold text-warm-900 group-hover:text-kvenno-orange-700 group-hover:underline underline-offset-4 decoration-2">
                {card.name}
              </h3>
            </a>
          ))}
        </div>
        <p className="mt-4 text-xs text-warm-500">{ARASAAC_CREDIT}</p>
      </section>
    </div>
  );
}

const ALL =
  'inline-flex min-h-11 items-center text-[0.9375rem] font-semibold text-kvenno-orange-700 underline underline-offset-4 decoration-1 hover:decoration-2';

function SectionTitle({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between border-t border-warm-200 pt-2">
      <h2 id={id} className="font-heading text-xl md:text-2xl font-bold text-warm-900">
        {title}
      </h2>
      {children}
    </div>
  );
}
