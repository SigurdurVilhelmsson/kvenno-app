import { Link } from 'react-router-dom';

import { Breadcrumbs } from '@kvenno/shared/components';
import type { BreadcrumbItem } from '@kvenno/shared/components';

import { GROUNDS, GamePicture } from '../pictures';

export type YearKey = '1-ar' | '2-ar' | '3-ar';

interface GamesHubProps {
  year: YearKey;
}

export interface GameCard {
  title: string;
  description: string;
  /** Filename without .html extension */
  slug: string;
  /**
   * The year whose game this is, where a hub carries a card for another year's game. The card
   * then opens that year's file and tells the game which year's list the student came from
   * (`?ar=1`), so the game's way back leads there.
   */
  year?: YearKey;
  /** The game has the virtual form of a lab the class does. */
  lab?: boolean;
}

/** One course of a year that is taught as two: its games under its own heading. */
export interface CourseSection {
  /** The course's name in the school's course plan, or what it covers where the plan gives none */
  name: string;
  /** The course code, which students know the course by */
  code: string;
  /** The term the course runs in */
  term: string;
  games: GameCard[];
}

/** A year lists its games flat, or under its courses when it has more than one. */
type YearGamesConfig = {
  breadcrumbLabel: string;
  yearLabel: string;
} & ({ games: GameCard[]; courses?: undefined } | { courses: CourseSection[]; games?: undefined });

export const yearGamesConfigs: Record<YearKey, YearGamesConfig> = {
  // The cards of every year are listed in the order the courses teach in
  // (course plans, 2026), which is not the book's order: the spring course of
  // year 1 opens on balancing equations, and year 3 takes thermodynamics last.
  // Each game's Námsleiðin line runs in the same order, and its chain-string
  // test holds the two together.
  '1-ar': {
    breadcrumbLabel: '1. ár',
    yearLabel: '1. árs',
    courses: [
      {
        name: 'Atóm og tengi',
        code: 'EFNA2AT02',
        term: 'haustönn',
        games: [
          {
            title: 'Einingagreining',
            description: 'Breyttu úr einni einingu í aðra með umreiknistuðlum',
            slug: 'dimensional-analysis',
            lab: true,
          },
          {
            title: 'Lotukerfið',
            description: 'Byggðu atóm og finndu frumefnunum stað í töflunni',
            slug: 'lotukerfid',
            lab: true,
          },
          {
            title: 'Nafnakerfið',
            description: 'Settu saman jónir og gefðu efnasamböndum nöfn',
            slug: 'nafnakerfid',
          },
          // The second-year game: EFNA2AT02 ends on rafeindaskipan, without the quantum
          // numbers, so this card names the sections a first-year uses (Siggi, 2026-12-23).
          // It is not a node of the Year 1 Námsleiðin line.
          {
            title: 'Rafeindabygging',
            description: '„Rafeindaskipan“, „Lotukerfi og rafeindir“ og „Gildisrafeindir og jónir“',
            slug: 'rafeindabygging',
            year: '2-ar',
          },
          {
            title: 'Upprifjun í EFNA2AT02',
            description: 'Blönduð dæmi fyrir tímaverkefnin og lokaprófið',
            slug: 'upprifjun-efni',
          },
        ],
      },
      {
        name: 'Mól og efnahvörf',
        code: 'EFNA2MH03',
        term: 'vorönn',
        games: [
          {
            title: 'Stilla efnajöfnur',
            description: 'Hafðu jafnmörg atóm beggja vegna örvarinnar',
            slug: 'stilla-efnajofnur',
            lab: true,
          },
          {
            title: 'Mólhugtakið',
            description: 'Teldu atóm með því að vigta þau',
            slug: 'molmassi',
          },
          {
            title: 'Reynsluformúlur',
            description: 'Finndu formúlu efnis út frá massa frumefnanna í því',
            slug: 'reynsluformulur',
          },
          {
            title: 'Takmarkandi hvarfefni',
            description: 'Hvort hvarfefnið klárast fyrst og hve mikið myndast?',
            slug: 'takmarkandi',
            lab: true,
          },
          {
            title: 'Útfellingarhvörf',
            description: 'Blandaðu lausnum og sjáðu hvenær botnfall myndast',
            slug: 'utfellingarhvorf',
          },
          {
            title: 'Lausnir',
            description: 'Búðu til lausn með réttum mólstyrk og þynntu hana',
            slug: 'lausnir',
            lab: true,
          },
          {
            title: 'Einingakeðjan',
            description: 'Finndu leiðina frá mælingu að svari',
            slug: 'einingakedjan',
          },
          {
            title: 'Upprifjun í EFNA2MH03',
            description: 'Blönduð dæmi fyrir æfingaprófið og lokaprófið',
            slug: 'upprifjun-mol',
          },
        ],
      },
    ],
  },
  '2-ar': {
    breadcrumbLabel: '2. ár',
    yearLabel: '2. árs',
    games: [
      {
        title: 'Lögmál Hess',
        description: 'Finndu vermisbreytingu efnahvarfs með því að leggja önnur hvörf saman',
        slug: 'hess-law',
        lab: true,
      },
      {
        title: 'Lífræn nafnagift',
        description: 'Lestu nafn sameindar úr byggingu hennar',
        slug: 'organic-nomenclature',
      },
      {
        title: 'Hvarfhraði',
        description: 'Hvað ræður því hve hratt efnahvarf gengur?',
        slug: 'kinetics',
        lab: true,
      },
      {
        title: 'Rafeindabygging',
        description: 'Raðaðu rafeindum í svigrúm og skrifaðu rafeindaskipan frumefna',
        slug: 'rafeindabygging',
      },
      {
        title: 'Oxun og afoxun',
        description: 'Fylgdu rafeindunum frá einu efni til annars',
        slug: 'redox-reactions',
        lab: true,
      },
      {
        title: 'Lewis-myndir',
        description: 'Teiknaðu sameindir og sýndu hvar gildisrafeindirnar eru',
        slug: 'lewis-structures',
      },
      {
        title: 'VSEPR-rúmfræði',
        description: 'Spáðu fyrir um lögun sameinda og skoðaðu þær í þrívídd',
        slug: 'vsepr-geometry',
      },
      {
        title: 'Millisameindakraftar',
        description: 'Hvað heldur sameindum saman í vökva og föstu efni?',
        slug: 'intermolecular-forces',
      },
      {
        title: 'Upprifjun í EFNA2EH05',
        description: 'Blönduð dæmi fyrir æfingaprófið og lokaprófið',
        slug: 'upprifjun-orka',
      },
    ],
  },
  '3-ar': {
    breadcrumbLabel: '3. ár',
    yearLabel: '3. árs',
    courses: [
      {
        name: 'Gas, jafnvægi, sýrur og basar',
        code: 'EFNA3JL05',
        term: 'haustönn',
        games: [
          {
            title: 'Gaslögmál',
            description: 'Þrýstingur, rúmmál og hitastig gass og hvernig þau tengjast',
            slug: 'gas-law-challenge',
            lab: true,
          },
          {
            title: 'Jafnvægisfastinn',
            description: 'Reiknaðu styrk efna við jafnvægi með Kc, Kp og ICE-töflum',
            slug: 'jafnvaegisfasti',
          },
          {
            title: 'Hliðrun jafnvægis',
            description: 'Raskaðu jafnvægi og spáðu fyrir um hvert það hliðrast',
            slug: 'equilibrium-shifter',
            lab: true,
          },
          {
            title: 'Sýrufastinn',
            description: 'Hve stór hluti af veikri sýru klofnar í vatni?',
            slug: 'syrufastinn',
          },
          {
            title: 'Stuðpúðasmíði',
            description: 'Blandaðu lausn sem heldur pH nærri óbreyttu',
            slug: 'buffer-recipe-creator',
          },
          {
            title: 'pH Títrun',
            description: 'Finndu styrk sýru og lestu títrunarferilinn',
            slug: 'ph-titration',
            lab: true,
          },
          {
            title: 'Leysnijafnvægi',
            description: 'Hvenær er lausn mettuð og hvað fellur út fyrst?',
            slug: 'leysnijafnvaegi',
          },
          {
            title: 'Gibbs-orka',
            description: 'Spáðu fyrir um hvaða efnahvörf eru sjálfgeng',
            slug: 'thermodynamics-predictor',
          },
          {
            title: 'Upprifjun í EFNA3JL05',
            description: 'Blönduð dæmi fyrir æfingaprófið og lokaprófið',
            slug: 'upprifjun-jafnvaegi',
          },
        ],
      },
      // The elective of the spring term. Its games stand on a line of their own. Two of them are
      // second-year games it begins on and returns to, opened with `?ar=3`.
      {
        name: 'Lotubundnir eiginleikar, rafefnafræði og kjarnaefnafræði',
        code: 'EFNA3RL05',
        term: 'valáfangi á vorönn',
        games: [
          {
            title: 'Rafeindabygging',
            description: 'Upprifjun á rafeindaskipan og svo þyngri frumefni og blokkirnar fjórar',
            slug: 'rafeindabygging',
            year: '2-ar',
          },
          {
            title: 'Lotubundnir eiginleikar',
            description: 'Hvað ræður stærð atóma og hve fast þau halda í rafeindirnar?',
            slug: 'lotubundnir-eiginleikar',
          },
          {
            title: 'Oxun og afoxun',
            description: 'Stilltu heil redox-hvörf í súrri og basískri lausn',
            slug: 'redox-reactions',
            year: '2-ar',
          },
          {
            title: 'Galvaníker',
            description: 'Tveir málmar, tvær lausnir og vír: hvaða spennu gefur kerið?',
            slug: 'galvaniker',
          },
          {
            title: 'Rafgreining',
            description: 'Láttu strauminn silfra skeið og reiknaðu hve mikið sest á hana',
            slug: 'rafgreining',
          },
          {
            title: 'Kjarnahvörf',
            description: 'Finndu hvaða kjarnar eru stöðugir og hvað verður úr hinum',
            slug: 'kjarnahvorf',
          },
          {
            title: 'Helmingunartími',
            description:
              'Reiknaðu hve mikið er eftir af geislavirku efni og hve gamall viður eða berg er',
            slug: 'helmingunartimi',
          },
          {
            title: 'Kjarnorka',
            description: 'Finndu hvaðan orkan í kjörnum kemur og hvernig kjarnaofni er stýrt',
            slug: 'kjarnorka',
          },
          {
            title: 'Upprifjun í EFNA3RL05',
            description: 'Blönduð dæmi fyrir kaflaprófin þrjú',
            slug: 'upprifjun-rafefni',
          },
        ],
      },
      // The elective of both terms. It begins on the second-year Lífræn nafnagift and
      // VSEPR-rúmfræði, which have sections made for it.
      {
        name: 'Lífræn efnafræði og lífefnafræði',
        code: 'EFNA3LÍ05',
        term: 'valáfangi á haustönn og vorönn',
        games: [
          {
            title: 'Lífræn nafnagift',
            description: 'Lestu nöfn lífrænna efna og nefndu etera, amín og rúmhverfur',
            slug: 'organic-nomenclature',
            year: '2-ar',
          },
          {
            title: 'VSEPR-rúmfræði',
            description: 'Finndu σ- og π-tengi og svigrúmablöndun í stærri sameindum',
            slug: 'vsepr-geometry',
            year: '2-ar',
          },
          {
            title: 'Lífræn efnahvörf',
            description: 'Fylgdu rafeindapörunum og finndu hvaða efni myndast',
            slug: 'lifraen-efnahvorf',
          },
          {
            title: 'Hendni',
            description: 'Er spegilmynd sameindar sama sameindin eða önnur?',
            slug: 'hendni',
          },
          {
            title: 'Sykrur',
            description: 'Frá opinni keðju að hring, sterkju og sellulósa',
            slug: 'sykrur',
          },
          {
            title: 'Fituefni',
            description: 'Hvers vegna er smjör fast og olía fljótandi, og hvernig verður sápa til?',
            slug: 'fituefni',
          },
          {
            title: 'Prótein',
            description: 'Hvernig leggst keðja úr amínósýrum saman og hvenær raknar hún sundur?',
            slug: 'protein',
          },
          {
            title: 'Upprifjun í EFNA3LÍ05',
            description: 'Blönduð dæmi fyrir prófin tvö',
            slug: 'upprifjun-lifraen',
          },
        ],
      },
    ],
  },
};

/** Where a card leads: its own year's game, or another year's with the hub's year named. */
export function gameHref(hub: YearKey, game: GameCard): string {
  if (!game.year || game.year === hub) return `/efnafraedi/${hub}/games/${game.slug}.html`;
  return `/efnafraedi/${game.year}/games/${game.slug}.html?ar=${hub.charAt(0)}`;
}

/** Every game on a year's page, in the order they are taught. */
export const gamesOf = (year: YearKey): GameCard[] => {
  const { courses, games } = yearGamesConfigs[year];
  return courses ? courses.flatMap((course) => course.games) : games;
};

/** On a game that holds the virtual form of a lab the class does. */
function LabMark() {
  return (
    <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-warm-100 px-2 py-0.5 text-xs font-semibold text-warm-700">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2v6l6 11a2 2 0 0 1-1.8 3H5.8a2 2 0 0 1-1.8-3l6-11V2M8.5 2h7M6.5 15h11" />
      </svg>
      Tilraun
    </span>
  );
}

/**
 * One game: what it is about as a picture, its name and a line on what the student does. The
 * picture lies beside the words on a phone, so four games show at once, and above them elsewhere.
 */
function GameTile({
  year,
  game,
  place,
  titleAs: Title,
}: {
  year: YearKey;
  game: GameCard;
  place: number;
  titleAs: 'h2' | 'h3';
}) {
  return (
    <a
      href={gameHref(year, game)}
      className="group flex gap-3.5 sm:flex-col sm:gap-0 rounded-card no-underline text-warm-800 outline-offset-4"
    >
      <span className="relative block w-[42%] max-w-44 max-[374px]:w-[34%] shrink-0 self-start overflow-hidden rounded-card sm:w-full sm:max-w-none">
        <GamePicture
          slug={game.slug}
          ground={GROUNDS[year]}
          className="w-full transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
        />
      </span>
      <span className="block min-w-0 flex-1 pt-0.5 sm:pt-3">
        {/* The longest names are one word. They are a size smaller on the narrowest phones, and
            wrap-break-word keeps them on the screen where the phone's own font is wide. */}
        <Title className="font-heading text-lg max-[374px]:text-base leading-snug wrap-break-word font-bold text-warm-900 group-hover:text-kvenno-orange-700 group-hover:underline underline-offset-4 decoration-2">
          <span className="mr-0.5 font-semibold text-warm-500">{place}.</span> {game.title}
        </Title>
        <span className="mt-0.5 block text-[0.9375rem] leading-snug text-warm-600">
          {game.description}
        </span>
        {game.lab && <LabMark />}
      </span>
    </a>
  );
}

function GamesGrid({
  year,
  games,
  titleAs,
}: {
  year: YearKey;
  games: GameCard[];
  titleAs: 'h2' | 'h3';
}) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-4">
      {games.map((game, i) => (
        <GameTile key={game.slug} year={year} game={game} place={i + 1} titleAs={titleAs} />
      ))}
    </div>
  );
}

/** From one year to another without going back up. */
function YearSwitch({ year }: { year: YearKey }) {
  return (
    <nav aria-label="Ár" className="flex rounded-btn bg-warm-100 p-1">
      {(Object.keys(yearGamesConfigs) as YearKey[]).map((key) => (
        <Link
          key={key}
          to={`/efnafraedi/${key}`}
          aria-current={key === year ? 'page' : undefined}
          className={`flex min-h-10 pointer-coarse:min-h-11 items-center rounded-md px-4 text-sm font-semibold no-underline transition-colors ${
            key === year ? 'bg-white text-warm-900 shadow-sm' : 'text-warm-600 hover:text-warm-900'
          }`}
        >
          {yearGamesConfigs[key].breadcrumbLabel}
        </Link>
      ))}
    </nav>
  );
}

export function GamesHub({ year }: GamesHubProps) {
  const config = yearGamesConfigs[year];

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Heim', href: '/' },
    { label: 'Efnafræði', href: '/efnafraedi' },
    { label: config.breadcrumbLabel },
  ];

  return (
    <div className="pt-4 md:pt-5">
      <Breadcrumbs items={breadcrumbItems} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-8">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900">
            Efnafræði, {config.breadcrumbLabel}
          </h1>
          <p className="mt-1 max-w-2xl text-warm-600">
            Viðfangsefnin standa í sömu röð og þau eru kennd. Merkið Tilraun er á þeim viðfangsefnum
            þar sem þú getur æft verklega tilraun fyrir tímann.
          </p>
        </div>
        <YearSwitch year={year} />
      </div>

      {config.courses ? (
        config.courses.map((course) => (
          <section
            key={course.code}
            aria-labelledby={`afangi-${course.code}`}
            className="mb-10 md:mb-12"
          >
            <div className="mb-4 flex flex-wrap items-baseline gap-x-3 border-t border-warm-200 pt-4 md:mb-5">
              <h2
                id={`afangi-${course.code}`}
                className="font-heading text-xl md:text-2xl font-bold text-warm-900"
              >
                {course.name}
              </h2>
              <p className="text-sm text-warm-600">
                {course.code}, {course.term}
              </p>
            </div>
            <GamesGrid year={year} games={course.games} titleAs="h3" />
          </section>
        ))
      ) : (
        <div className="border-t border-warm-200 pt-5 md:pt-6">
          <GamesGrid year={year} games={config.games} titleAs="h2" />
        </div>
      )}

      {year !== '1-ar' && (
        <p className="mt-10 border-t border-warm-200 pt-5 text-warm-600">
          <strong className="font-semibold text-warm-800">Tilraunaskýrslur:</strong> Yfirferð á
          skýrslum er í vinnslu.
        </p>
      )}
    </div>
  );
}
