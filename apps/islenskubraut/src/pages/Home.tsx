import { useSearchParams } from 'react-router-dom';

import { Container } from '@kvenno/shared/components';

import { CategoryCard } from '../components/CategoryCard';
import { LEVELS } from '../components/LevelSelector';
import { ArasaacCredit } from '../components/Pictogram';
import { categories } from '../data';
import { useDrog } from '../drog';

export function Home() {
  // A new category stays off the grid until a teacher has read it (`draft:` in its YAML); its
  // page works at its address, and `?drog` shows it here. While the drafts are live
  // (`DROG_BIRT`) it is on the grid for everyone.
  const { show } = useDrog();
  const shown = categories.filter((c) => !c.draft || show);
  const [params, setParams] = useSearchParams();
  const asked = params.get('stig');
  const level = LEVELS.find((l) => l.value === asked)?.value ?? 'A1';
  const choose = (next: string) =>
    setParams(
      (now) => {
        const after = new URLSearchParams(now);
        after.set('stig', next);
        return after;
      },
      { replace: true }
    );

  return (
    <Container className="pt-6 md:pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-8">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-warm-900">
            Lærðu orð og segðu frá
          </h1>
          <p className="mt-1 text-warm-600 md:text-lg">
            Veldu stig og spjald. Hlustaðu, segðu setningar og skrifaðu.
          </p>
        </div>
        <div
          role="group"
          aria-label="Stig"
          className="flex w-full rounded-btn bg-warm-100 p-1 sm:w-auto"
        >
          {LEVELS.map(({ value, label, description }) => (
            <button
              key={value}
              type="button"
              aria-pressed={level === value}
              onClick={() => choose(value)}
              className={`min-h-12 flex-1 cursor-pointer rounded-md px-3 text-center leading-tight transition-colors sm:px-5 ${
                level === value
                  ? 'bg-white text-warm-900 shadow-sm'
                  : 'text-warm-600 hover:text-warm-900'
              }`}
            >
              <span className="block font-bold">{label}</span>
              <span className="block text-xs">{description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-7 border-t border-warm-200 pt-5 sm:grid-cols-2 md:gap-y-9 md:pt-6 lg:grid-cols-4">
        {shown.map((category) => (
          <CategoryCard key={category.id} category={category} level={level} />
        ))}
      </div>

      <p className="mt-10 border-t border-warm-200 pt-5 text-warm-600">
        <strong className="font-semibold text-warm-800">Fyrir kennara:</strong> Með hverju spjaldi
        fylgja blöð til að prenta: spjaldið sjálft, orðalisti, giskaleikur og ritunarverkefni.
      </p>
      <ArasaacCredit className="mt-4" />
    </Container>
  );
}
