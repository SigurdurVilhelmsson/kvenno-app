import { Link } from 'react-router-dom';

import { darker, lighter } from '@kvenno/shared/components';

import { Category, Level } from '../data/types';
import { Pictogram, pictureFor } from './Pictogram';

interface CategoryCardProps {
  category: Category;
  /** The level the card opens at. */
  level: Level;
}

/** Three words of each card, chosen for pictures that are told apart at a glance. */
const WORDS: Record<string, string[]> = {
  dyr: ['gæludýr', 'villt dýr', 'húsdýr'],
  matur: ['ávöxtur', 'drykkur', 'kjúklingur'],
  farartaeki: ['bíll', 'hjól', 'flugvél'],
  manneskja: ['læknir', 'kokkur', 'listamaður'],
  stadir: ['hús', 'búð', 'sundlaug'],
  klaednadur: ['húfa', 'jakki', 'sokkar'],
  skolinn: ['bók', 'blýantur', 'tölva'],
};

/** What each card covers, in one line under its name. */
const COVERS: Record<string, string> = {
  dyr: 'Gæludýr, villt dýr og húsdýr',
  matur: 'Tegundir, bragð og undirbúningur',
  farartaeki: 'Á landi, sjó og í lofti',
  manneskja: 'Útlit, starf og athafnir',
  stadir: 'Tegundir bygginga og hvað maður gerir þar',
  klaednadur: 'Tegundir, litir, efni og hvenær þau eru notuð',
  skolinn: 'Hlutir, staðir, fög og fyrirmæli',
};

export function CategoryCard({ category, level }: CategoryCardProps) {
  const words = (WORDS[category.id] ?? []).filter((word) => pictureFor(category.id, word));
  return (
    <Link
      to={`/spjald/${category.id}?stig=${level}`}
      className="group block rounded-card no-underline outline-offset-4"
    >
      <span
        className="flex justify-around gap-1 rounded-card px-2 pt-4 pb-3"
        style={{ backgroundColor: lighter(category.color, 0.86) }}
      >
        {words.map((word) => (
          <span key={word} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1">
              <Pictogram id={pictureFor(category.id, word)!} size={72} />
            </span>
            <span className="text-sm font-medium" style={{ color: darker(category.color, 0.25) }}>
              {word}
            </span>
          </span>
        ))}
      </span>
      <h2 className="mt-3 font-heading text-lg leading-snug font-bold text-warm-900 underline-offset-4 decoration-2 group-hover:underline">
        {category.name}
      </h2>
      <span className="mt-0.5 block text-[0.9375rem] leading-snug text-warm-600">
        {COVERS[category.id] ?? category.description}
      </span>
    </Link>
  );
}
