import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  anyTask,
  blanksTask,
  numberTask,
  type SectionProps,
} from '@shared/components/Sections';
import { Ball, Beaker, Scattered } from '@shared/components/Shaded';

import { JONIR_ITEMS, JONIR_TITLE, SALTS, dissolving } from '../data/jonir';

const TASKS = JONIR_ITEMS.map((one) =>
  one.kind === 'blanks' ? anyTask(blanksTask(one.item)) : anyTask(numberTask(one.item))
);

const EXAMPLE = SALTS.MgCl2;
/** Formula units in the drawn glass. */
const UNITS = 4;
const COLORS = { cation: '#fdba74', anion: '#d9f99d' };
const GLASS = { x: 14, y: 8, width: 132, height: 104 };
const LEVEL = 34;

/** Four formula units of MgCl₂ in water: four of the one ion and eight of the other. */
function Example() {
  const { cation, anion } = EXAMPLE;
  const groups = [
    { kind: cation.formula, count: cation.count * UNITS, color: COLORS.cation, r: 6 },
    { kind: anion.formula, count: anion.count * UNITS, color: COLORS.anion, edge: '#65a30d', r: 6 },
  ];
  return (
    <figure className="rounded-lg border border-warm-200 p-3 text-center text-sm text-warm-700 phone:p-2">
      <svg
        viewBox="0 0 160 120"
        role="img"
        aria-label={`Bikarglas með ${groups[0].count} ${cation.formula} og ${groups[1].count} ${anion.formula}`}
        className="mx-auto block h-44 w-auto phone:h-32"
      >
        <Beaker {...GLASS} level={LEVEL}>
          <Scattered
            groups={groups}
            room={(r) => ({
              left: GLASS.x + r + 3,
              right: GLASS.x + GLASS.width - r - 3,
              top: LEVEL + r + 5,
              bottom: GLASS.y + GLASS.height - r - 3,
            })}
          />
        </Beaker>
      </svg>
      <figcaption>
        <span className="flex flex-wrap justify-center gap-x-4">
          {groups.map(({ kind, count, color, edge }) => (
            <span key={kind} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <svg viewBox="-7 -7 14 14" className="h-4 w-4" aria-hidden="true">
                <Ball x={0} y={0} r={6} color={color} stroke={edge} strokeWidth={0.7} />
              </svg>
              {count} {kind}
            </span>
          ))}
        </span>
        <span className="mt-1 block">
          {UNITS} formúlueiningar af {EXAMPLE.formula} í vatni
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Jónir í lausn: eight items, from counting the ions of one formula unit to the concentration of
 * an ion in a solution made from a weighed salt.
 */
export function JonirILausn(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={JONIR_TITLE}
      total={TASKS.length}
      opening={(onDone) => (
        <TeachingPage
          heading="Salt leysist upp í jónir"
          onStart={onDone}
          words={
            <>
              <p>
                Þegar salt leysist upp í vatni skiljast jónirnar að. Formúlan segir hve margar af
                hvorri tegund koma úr hverri formúlueiningu.
              </p>
              <p className="text-center text-lg font-semibold text-warm-800 phone:text-base">
                {dissolving(EXAMPLE)}
              </p>
              <p>
                Úr einu móli af {EXAMPLE.formula} koma því tvö mól af {EXAMPLE.anion.formula}. Í{' '}
                <span className="whitespace-nowrap">0,10 M</span> lausn er styrkur{' '}
                {EXAMPLE.cation.formula} <span className="whitespace-nowrap">0,10 M</span> en
                styrkur {EXAMPLE.anion.formula} <span className="whitespace-nowrap">0,20 M</span>.
              </p>
              <InfoBox kind="remember">
                Styrkur jónar = styrkur saltsins × fjöldi jónarinnar í formúlunni.
              </InfoBox>
            </>
          }
          beside={<Example />}
        />
      )}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
