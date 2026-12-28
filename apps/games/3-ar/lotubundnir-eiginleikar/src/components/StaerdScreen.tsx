import { Ball, InfoBox } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { COVALENT } from '../data/radii';
import { BOOK_RADIUS, ION_RADIUS, STAERD_ITEMS, STAERD_TITLE } from '../data/staerd';
import { ATOM_COLOR, AtomRow, type RowBall } from './AtomRow';
import type { Pictures, SectionProps } from './ItemPractice';
import { TaughtSection } from './Teach';

/** Two atoms that touch, and the distance between their nuclei. */
function BondPicture({
  names,
  radii,
  distance,
  label,
}: {
  names: readonly [string, string];
  radii: readonly [number, number];
  /** What is written over the measure: a number, or a question mark. */
  distance: string;
  label: string;
}) {
  const k = 0.42;
  const [r1, r2] = radii.map((r) => r * k);
  const x1 = 200 - r2;
  const x2 = 200 + r1;
  const y = 34 + Math.max(r1, r2);
  const asked = distance === '?';
  return (
    <svg
      viewBox={`0 0 400 ${y + Math.max(r1, r2) + 6}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <Ball x={x1} y={y} r={r1} color={ATOM_COLOR.nonmetal} />
      <Ball x={x2} y={y} r={r2} color={ATOM_COLOR.nonmetal} />
      <g stroke="#1c1917" strokeWidth="1.4" aria-hidden="true">
        <line x1={x1} y1={20} x2={x2} y2={20} />
        <line x1={x1} y1={14} x2={x1} y2={y} strokeDasharray="3 3" />
        <line x1={x2} y1={14} x2={x2} y2={y} strokeDasharray="3 3" />
      </g>
      <g textAnchor="middle" fontWeight={700} aria-hidden="true">
        <text
          x={(x1 + x2) / 2}
          y={15}
          fontSize={asked ? 20 : 15}
          fill={asked ? '#c2410c' : '#1c1917'}
        >
          {distance}
        </text>
        <text x={x1} y={y + r1 * 0.6} fontSize={15} fill="#1c1917">
          {names[0]}
        </text>
        <text x={x2} y={y + r2 * 0.6} fontSize={15} fill="#1c1917">
          {names[1]}
        </text>
      </g>
    </svg>
  );
}

const pm = (value: number) => `${formatDecimal(value)} pm`;

const ballOf = (name: string, radius: number, color: string, value = false): RowBall => ({
  name,
  pm: radius,
  color,
  ...(value ? { value: formatDecimal(radius) } : {}),
});

const { metal, nonmetal } = ATOM_COLOR;

const PICTURES: Pictures = {
  cl2: () => (
    <BondPicture
      names={['Cl', 'Cl']}
      radii={[BOOK_RADIUS.Cl, BOOK_RADIUS.Cl]}
      distance={pm(2 * BOOK_RADIUS.Cl)}
      label={`Tvö klóratóm sem snertast. Milli kjarnanna eru ${pm(2 * BOOK_RADIUS.Cl)}.`}
    />
  ),
  icl: (out) => (
    <BondPicture
      names={['I', 'Cl']}
      radii={[BOOK_RADIUS.I, BOOK_RADIUS.Cl]}
      distance={out ? pm(BOOK_RADIUS.I + BOOK_RADIUS.Cl) : '?'}
      label="Joðatóm og klóratóm sem snertast. Merkt er fjarlægðin milli kjarnanna, sem spurt er um."
    />
  ),
  'atom-rod': (out) =>
    out && (
      <AtomRow
        label="Frá minnsta til stærsta: Cl, P, Na, K."
        balls={[
          ballOf('Cl', COVALENT.Cl, nonmetal),
          ballOf('P', COVALENT.P, nonmetal),
          ballOf('Na', COVALENT.Na, metal),
          ballOf('K', COVALENT.K, metal),
        ]}
        scale={0.22}
      />
    ),
  hvarf: () => (
    <div
      className="grid grid-cols-2 gap-3"
      role="img"
      aria-label="Fyrir hvarfið er A stærra en B. Eftir það hefur A minnkað og B stækkað, og B er orðið stærra."
    >
      {(
        [
          ['Fyrir', COVALENT.Na, COVALENT.Cl],
          ['Eftir', ION_RADIUS['Na⁺'], ION_RADIUS['Cl⁻']],
        ] as const
      ).map(([when, a, b]) => (
        <div key={when} className="rounded-lg border border-warm-200 p-2" aria-hidden="true">
          <p className="text-center text-sm font-semibold text-warm-700">{when}</p>
          <svg viewBox="0 0 200 132" className="block h-auto w-full">
            <Ball x={55} y={104 - a * 0.29} r={a * 0.29} color="#94a3b8" />
            <Ball x={148} y={104 - b * 0.29} r={b * 0.29} color="#94a3b8" />
            <g fontSize={20} fontWeight={700} textAnchor="middle" fill="#1c1917">
              <text x={55} y={126}>
                A
              </text>
              <text x={148} y={126}>
                B
              </text>
            </g>
          </svg>
        </div>
      ))}
    </div>
  ),
  samrafeinda: (out) =>
    out && (
      <AtomRow
        label="Frá minnstu til stærstu: Ca²⁺, K⁺, Cl⁻, S²⁻."
        balls={(['Ca²⁺', 'K⁺', 'Cl⁻', 'S²⁻'] as const).map((name) =>
          ballOf(name, ION_RADIUS[name], name.endsWith('⁺') ? metal : nonmetal)
        )}
        scale={0.22}
      />
    ),
  'eigid-atom': (out) =>
    out && (
      <AtomRow
        label="Frá minnsta til stærsta: Al³⁺, S, Al, S²⁻."
        balls={[
          ballOf('Al³⁺', ION_RADIUS['Al³⁺'], metal),
          ballOf('S', BOOK_RADIUS.S, nonmetal),
          ballOf('Al', BOOK_RADIUS.Al, metal),
          ballOf('S²⁻', ION_RADIUS['S²⁻'], nonmetal),
        ]}
        scale={0.22}
      />
    ),
};

const TEN: readonly (keyof typeof ION_RADIUS)[] = ['O²⁻', 'F⁻', 'Na⁺', 'Mg²⁺'];

/** 4. Stærð atóma og jóna: what a radius is, and what happens to it when electrons come or go. */
export function StaerdScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={STAERD_TITLE}
      heading="Hvar endar atóm?"
      items={STAERD_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Rafeindirnar hafa engin skýr ytri mörk, svo stærðin er mæld á milli kjarna.{' '}
            <strong>Atómradíus</strong> er helmingur fjarlægðarinnar milli kjarna tveggja eins atóma
            sem tengjast.
          </p>
          <BondPicture
            names={['Br', 'Br']}
            radii={[BOOK_RADIUS.Br, BOOK_RADIUS.Br]}
            distance={pm(2 * BOOK_RADIUS.Br)}
            label={`Tvö brómatóm sem snertast. Milli kjarnanna eru ${pm(2 * BOOK_RADIUS.Br)}.`}
          />
          <p>
            Í Br₂ eru {pm(2 * BOOK_RADIUS.Br)} milli kjarnanna, svo radíus brómatóms er{' '}
            <span className="whitespace-nowrap">{pm(BOOK_RADIUS.Br)}</span>. Lengd tengis milli
            ólíkra atóma er nálægt summunni af radíusum þeirra.
          </p>
        </>
      }
      beside={
        <>
          <InfoBox heading="Þegar atóm verður að jón" level={3}>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                <strong>Katjón er minni en atómið.</strong> Oft hverfur allt ysta hvolfið, og
                rafeindirnar sem eftir eru hrinda hver annarri minna frá sér.
              </li>
              <li>
                <strong>Anjón er stærri en atómið.</strong> Fleiri rafeindir á sama hvolfi hrinda
                hver annarri meira frá sér, en kjarninn er óbreyttur.
              </li>
            </ul>
          </InfoBox>
          <InfoBox heading="Samrafeinda jónir" level={3}>
            <p className="mb-2">
              Þessar jónir hafa allar 10 rafeindir. Þá ræður fjöldi róteinda: því fleiri sem þær
              eru, því fastar togar kjarninn og því minni er jónin. Tölurnar eru radíusar í pm.
            </p>
            <AtomRow
              label={`Radíusar í pm: ${TEN.map((name) => `${name} ${ION_RADIUS[name]}`).join(', ')}.`}
              balls={TEN.map((name) =>
                ballOf(name, ION_RADIUS[name], name.endsWith('⁺') ? metal : nonmetal, true)
              )}
              scale={0.24}
            />
          </InfoBox>
        </>
      }
    />
  );
}
