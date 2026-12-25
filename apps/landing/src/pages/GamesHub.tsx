import { Link } from 'react-router-dom';

import { Breadcrumbs, Card, Badge } from '@kvenno/shared/components';
import type { BreadcrumbItem } from '@kvenno/shared/components';

type YearKey = '1-ar' | '2-ar' | '3-ar';

interface GamesHubProps {
  year: YearKey;
}

interface GameCard {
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
}

/** One course of a year that is taught as two: its games under its own heading. */
interface CourseSection {
  /** The course's name in the school's course plan */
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

const yearGamesConfigs: Record<YearKey, YearGamesConfig> = {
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
            description: 'Námsleikur um einingagreiningu í efnafræði',
            slug: 'dimensional-analysis',
          },
          {
            title: 'Lotukerfið',
            description: 'Kynntu þér lotukerfið, frumefni og atómbyggingu',
            slug: 'lotukerfid',
          },
          {
            title: 'Nafnakerfið',
            description: 'Læra nöfn efnasambanda og nafnareglur',
            slug: 'nafnakerfid',
          },
          // The second-year game: EFNA2AT02 ends on rafeindaskipan, without the quantum
          // numbers, so this card names the sections a first-year uses (Siggi, 2026-12-23).
          // It is not a node of the Year 1 Námsleiðin line.
          {
            title: 'Rafeindabygging',
            description:
              'Rafeindaskipan frumefna og jóna: Stig 2, Stig 3 og Gildisrafeindir og jónir',
            slug: 'rafeindabygging',
            year: '2-ar',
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
            description: 'Lærðu að stilla efnajöfnur',
            slug: 'stilla-efnajofnur',
          },
          {
            title: 'Mólhugtakið',
            description: 'Mólmassi, mól-umbreytingar og tala Avogadros',
            slug: 'molmassi',
          },
          {
            title: 'Reynsluformúlur',
            description: 'Frá prósentusamsetningu að reynsluformúlu, og þaðan að sameindaformúlu',
            slug: 'reynsluformulur',
          },
          {
            title: 'Takmarkandi hvarfefni',
            description: 'Takmarkandi hvarfefni og hlutfallaefnafræði',
            slug: 'takmarkandi',
          },
          {
            title: 'Útfellingarhvörf',
            description: 'Leysnireglur, botnfall og nettójónajöfnur',
            slug: 'utfellingarhvorf',
          },
          {
            title: 'Lausnir',
            description: 'Mólstyrkur og þynning lausna',
            slug: 'lausnir',
          },
          {
            title: 'Einingakeðjan',
            description: 'Byggðu leiðina frá mælingu að svari og láttu einingarnar styttast út',
            slug: 'einingakedjan',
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
        description: 'Lærðu um lögmál Hess og orkubreytingar í efnahvörfum',
        slug: 'hess-law',
      },
      {
        title: 'Lífræn nafnagift',
        description: 'Lærðu IUPAC-nafnakerfið fyrir alkana, alkena, alkýna og virka hópa',
        slug: 'organic-nomenclature',
      },
      {
        title: 'Hvarfhraði',
        description: 'Lærðu um hvarfhraða, hraðalögmál og hvarfgang í efnahvörfum',
        slug: 'kinetics',
      },
      {
        title: 'Rafeindabygging',
        description: 'Skammtatölur, svigrúm og rafeindaskipan (Kafli 6)',
        slug: 'rafeindabygging',
      },
      {
        title: 'Oxun og afoxun',
        description: 'Lærðu um oxunartölur, rafeindaflutning og hvernig redox-hvörf eru stillt',
        slug: 'redox-reactions',
      },
      {
        title: 'Lewis-formúlur',
        description: 'Lærðu að teikna Lewis-formúlur og skilja rafeindasamsetningu sameinda',
        slug: 'lewis-structures',
      },
      {
        title: 'VSEPR-rúmfræði',
        description: 'Lærðu um lögun sameinda með VSEPR-kenningunni',
        slug: 'vsepr-geometry',
      },
      {
        title: 'Millisameindakraftar',
        description: 'Lærðu um millisameindakrafta og áhrif þeirra á eðliseiginleika',
        slug: 'intermolecular-forces',
      },
    ],
  },
  '3-ar': {
    breadcrumbLabel: '3. ár',
    yearLabel: '3. árs',
    games: [
      {
        title: 'Gaslögmál',
        description: 'Gagnvirkur leikur um gaslögmálin (PV=nRT) með nærmynd',
        slug: 'gas-law-challenge',
      },
      {
        title: 'Jafnvægisfastinn',
        description: 'Kc, Kp, hvarfstuðullinn Q og ICE-töflur',
        slug: 'jafnvaegisfasti',
      },
      {
        title: 'Jafnvægisstjóri',
        description: 'Hvernig jafnvægi hliðrast við álag: lögmál Le Chateliers',
        slug: 'equilibrium-shifter',
      },
      {
        title: 'Sýrufastinn',
        description: 'Hvað Ka er, hvaðan hann kemur og hvenær nálgunina má nota',
        slug: 'syrufastinn',
      },
      {
        title: 'Stuðpúðasmíði',
        description: 'Henderson-Hasselbalch jafnan og stuðpúðalausnir',
        slug: 'buffer-recipe-creator',
      },
      {
        title: 'pH Títrun',
        description: 'Gagnvirkur leikur um sýru-basa títrun',
        slug: 'ph-titration',
      },
      {
        title: 'Leysnijafnvægi',
        description: 'Leysnimargfeldi, mólarleysni, samjónahrif og hlutfelling',
        slug: 'leysnijafnvaegi',
      },
      {
        title: 'Varmafræði spámaður',
        description: 'Læra um efnahvörf og varmafræði',
        slug: 'thermodynamics-predictor',
      },
    ],
  },
};

/** Where a card leads: its own year's game, or another year's with the hub's year named. */
function gameHref(hub: YearKey, game: GameCard): string {
  if (!game.year || game.year === hub) return `/efnafraedi/${hub}/games/${game.slug}.html`;
  return `/efnafraedi/${game.year}/games/${game.slug}.html?ar=${hub.charAt(0)}`;
}

function GamesGrid({
  year,
  games,
  titleAs: Title,
}: {
  year: YearKey;
  games: GameCard[];
  titleAs: 'h2' | 'h3';
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 md:gap-8 mb-12">
      {games.map((game) => (
        <a
          key={game.slug}
          href={gameHref(year, game)}
          className="bg-surface-raised border-2 border-kvenno-orange rounded-card p-5 md:p-8 no-underline text-warm-800 shadow-md flex flex-col transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-orange"
        >
          <Title className="font-heading text-kvenno-orange text-xl md:text-2xl font-bold mb-2 md:mb-4 wrap-break-word md:wrap-normal">
            {game.title}
          </Title>
          <p className="text-warm-500 flex-grow">{game.description}</p>
          <Badge variant="success" className="mt-3 md:mt-4 self-start">
            ✓ Í notkun
          </Badge>
        </a>
      ))}
    </div>
  );
}

export function GamesHub({ year }: GamesHubProps) {
  const config = yearGamesConfigs[year];

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'Heim', href: '/' },
    { label: 'Efnafræði', href: '/efnafraedi' },
    { label: config.breadcrumbLabel, href: `/efnafraedi/${year}` },
    { label: 'Leikir' },
  ];

  return (
    <>
      {/* Breadcrumbs */}
      <div className="py-3 md:py-4">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      {/* Back Button */}
      <Link
        to={`/efnafraedi/${year}`}
        className="inline-flex items-center gap-2 mb-6 md:mb-8 px-4 py-2 min-h-[44px] border-2 border-kvenno-orange text-kvenno-orange no-underline rounded-btn font-medium transition-all duration-200 ease-out hover:bg-kvenno-orange hover:text-white"
        aria-label={`Fara til baka í ${config.yearLabel} efnafræði`}
      >
        &larr; Til baka
      </Link>

      {/* Page Title. Phones get a tighter card and a 30px heading so the first
          games show above the fold; md: restores the desktop sizes. The year is
          kept on one line so the title cannot break between "1." and "árs". */}
      <Card variant="elevated" padding="none" className="text-center p-6 md:p-8 mb-8 md:mb-12">
        <h1 className="font-heading text-kvenno-orange text-3xl md:text-[2.5rem] md:leading-[calc(2.5/2.25)] font-bold mb-2">
          Leikir og æfingar <span className="whitespace-nowrap">– {config.yearLabel}</span>
        </h1>
        <p className="text-base md:text-lg text-warm-500">Veldu leik til að æfa þig</p>
      </Card>

      {/* Games Grid. One column on a phone held upright, two on one held
          sideways (sm:), and the desktop grid from md: on. The card padding and
          title size step down below md: so a long one-word title such as
          "Millisameindakraftar" fits a 320px screen, with wrap-break-word as the
          backstop; md:wrap-normal keeps tablet and desktop wrapping as it was.
          A year with two courses shows each under its name, so a student finds
          the games of the course they are in; the card titles are then h3. */}
      {config.courses ? (
        config.courses.map((course) => (
          <section key={course.code} aria-labelledby={`afangi-${course.code}`}>
            <div className="mb-4 md:mb-6">
              <h2
                id={`afangi-${course.code}`}
                className="font-heading text-warm-800 text-2xl md:text-3xl font-bold"
              >
                {course.name}
              </h2>
              <p className="text-sm md:text-base text-warm-500">
                {course.code}, {course.term}
              </p>
            </div>
            <GamesGrid year={year} games={course.games} titleAs="h3" />
          </section>
        ))
      ) : (
        <GamesGrid year={year} games={config.games} titleAs="h2" />
      )}
    </>
  );
}
