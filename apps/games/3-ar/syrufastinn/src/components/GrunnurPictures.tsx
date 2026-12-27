import { Beaker, CardPicture, Scattered } from '@shared/components';
import { PARTICLE_COLOR, PARTICLE_LABEL } from '@shared/components/ParticleBeaker';
import { formatDecimal, formatScientific } from '@shared/utils';

import { DILUTION_ROWS, TIMES_LESS_H, TITRATION_PREDICTION } from '../data/grunnur';

/**
 * The pictures over the two predictions of "Sýrur, basar og pH" (docs/drawing-style.md): the
 * same glass thinned again and again, and the two acids that wait for the base. What is asked
 * is a question mark until the prediction is in. Particles are amounts on one fixed scale.
 */

const H = PARTICLE_COLOR.H3O;

const WIDTH = 480;

/** A short phone needs the room for the options: a smaller picture, and no key under it. */
const SHORT_PHONE =
  '[@media(max-width:639.98px)_and_(max-height:600px)]:max-w-[14rem] [@media(max-width:639.98px)_and_(max-height:600px)]:[&_[data-picture-key]]:hidden';

// ───────────────────────────── thinned again and again ─────────────────────────────

const ROW = { y: 8, width: 62, height: 84, level: 34 };
const ROW_FOOT = ROW.y + ROW.height;
const ROW_STEP = (WIDTH - 12 - ROW.width) / (DILUTION_ROWS.length - 1);
/** The H⁺ in the first glass. A tenth is left after each dilution: four balls, then less than one. */
const FIRST_COUNT = 40;
/** What one ball stands for: with less than that a glass shows none, and the key says so. */
const BALL_TEXT = formatScientific(DILUTION_ROWS[0].concentration / FIRST_COUNT, 2);

export function DilutionPicture({ revealed }: { revealed: boolean }) {
  const [first] = DILUTION_ROWS;
  const pH = (value: number) => formatDecimal(value, 2);
  return (
    <div className={`mx-auto max-w-[30rem] ${SHORT_PHONE}`} data-grunnur-picture="thynning">
      <CardPicture
        width={WIDTH}
        height={100}
        label={`Saltsýra í glasi, þynnt tífalt ${DILUTION_ROWS.length - 1} sinnum í röð. pH í fyrsta glasinu er ${pH(first.pH)}. ${
          revealed
            ? `Svo er það ${DILUTION_ROWS.slice(1)
                .map((row) => pH(row.pH))
                .join(', ')}.`
            : 'pH í hinum er það sem spurt er um.'
        }`}
        columns={DILUTION_ROWS.map((row, i) => {
          const asked = i > 0 && !revealed;
          return {
            at: 4 + ROW.width / 2 + i * ROW_STEP,
            name: i === 0 ? 'Fyrst' : `${i}.`,
            value: asked ? '?' : i === 0 ? `pH ${pH(row.pH)}` : pH(row.pH),
            asked,
          };
        })}
        keys={[{ ...H, name: `${PARTICLE_LABEL.H3O}, hver kúla ${BALL_TEXT} M (minna sést ekki)` }]}
      >
        {DILUTION_ROWS.map((row, i) => {
          const x = 4 + i * ROW_STEP;
          const count = Math.round((FIRST_COUNT * row.concentration) / first.concentration);
          return (
            <g key={row.times} data-glass={row.times} data-count={count}>
              <Beaker {...ROW} x={x} marks={false}>
                <Scattered
                  groups={[{ kind: 'H', count, color: H.color, edge: H.edge, r: 3.2 }]}
                  room={(r) => ({
                    left: x + r + 4,
                    right: x + ROW.width - r - 4,
                    top: ROW.level + r + 4,
                    bottom: ROW_FOOT - r - 3,
                  })}
                />
              </Beaker>
              {i > 0 && (
                <path
                  d={`M${x - (ROW_STEP - ROW.width) + 2} 60 h${ROW_STEP - ROW.width - 6} m-4 -4 l4 4 l-4 4`}
                  fill="none"
                  stroke="#7a7168"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          );
        })}
      </CardPicture>
    </div>
  );
}

// ──────────────────────────────── two acids and a base ────────────────────────────────

const GLASS = { y: 10, width: 190, height: 124, level: 34 };
const FOOT = GLASS.y + GLASS.height;
/** The acid's molecules in each glass: the same mólstyrkur and the same volume. */
const ACID_UNITS = 40;

export function TitrationPicture({ revealed }: { revealed: boolean }) {
  const [strong, weak] = TITRATION_PREDICTION.rows;
  const free = Math.round(ACID_UNITS / TIMES_LESS_H);
  const glasses = [
    {
      row: strong,
      x: 14,
      name: 'Saltsýra',
      counts: { HA: 0, A: 0, Cl: ACID_UNITS, H3O: ACID_UNITS },
    },
    {
      row: weak,
      x: WIDTH - 14 - GLASS.width,
      name: 'Ediksýra',
      counts: { HA: ACID_UNITS - free, A: free, Cl: 0, H3O: free },
    },
  ];
  const RADII = { HA: 6.6, A: 6.2, Cl: 5.4, H3O: 4.2 };
  const kinds = ['HA', 'A', 'Cl', 'H3O'] as const;
  return (
    <div
      className={`mx-auto max-w-[28rem] phone:max-w-[19rem] ${SHORT_PHONE}`}
      data-grunnur-picture="titrun"
    >
      <CardPicture
        width={WIDTH}
        height={142}
        label={`${TITRATION_PREDICTION.setup} ${
          revealed
            ? `Hvort glas þarf ${strong.base} af NaOH.`
            : 'Hve mikið NaOH hvort glas þarf er það sem spurt er um.'
        }`}
        columns={glasses.map(({ row, x, name }) => ({
          at: x + GLASS.width / 2,
          name: `${name}, pH ${row.pH}`,
          value: revealed ? `${row.base} NaOH` : '? mL NaOH',
          asked: !revealed,
        }))}
        keys={[...kinds.map((kind) => ({ ...PARTICLE_COLOR[kind], name: PARTICLE_LABEL[kind] }))]}
      >
        {glasses.map(({ x, name, counts }) => (
          <Beaker key={name} {...GLASS} x={x}>
            <Scattered
              groups={kinds
                .filter((kind) => counts[kind] > 0)
                .map((kind) => ({
                  kind,
                  count: counts[kind],
                  color: PARTICLE_COLOR[kind].color,
                  edge: PARTICLE_COLOR[kind].edge,
                  r: RADII[kind],
                }))}
              room={(r) => ({
                left: x + r + 4,
                right: x + GLASS.width - r - 4,
                top: GLASS.level + r + 4,
                bottom: FOOT - r - 3,
              })}
            />
          </Beaker>
        ))}
      </CardPicture>
    </div>
  );
}
