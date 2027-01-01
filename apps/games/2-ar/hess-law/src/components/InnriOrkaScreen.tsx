import { Ball, CardPicture, InfoBox, NEW_NUMBERS_NOTE, versionAt } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  anyTask,
  choiceTask,
  numberTask,
  type SectionProps,
} from '@shared/components/Sections';

import { INNRI_ORKA_ITEMS, INNRI_ORKA_TITLE } from '../data/innri-orka';

const TASKS = INNRI_ORKA_ITEMS.map((one) =>
  one.kind === 'number'
    ? one.versions.map((item) => anyTask(numberTask(item)))
    : one.versions.map((item) => anyTask(choiceTask(item)))
);

const HEAT = '#dc2626';
const WORK = '#1d4ed8';

/** An arrow from one place to another, as thick as the words beside it can carry. */
function Arrow({ x1, y, x2, color }: { x1: number; y: number; x2: number; color: string }) {
  const way = Math.sign(x2 - x1);
  return (
    <g>
      <line
        x1={x1}
        y1={y}
        x2={x2 - way * 8}
        y2={y}
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path d={`M${x2} ${y}l${-way * 13} -8v16z`} fill={color} />
    </g>
  );
}

/** Energy into the system on the left, and out of it on the right, as heat and as work. */
function FourWays() {
  return (
    <CardPicture
      width={320}
      height={148}
      label="Kerfið er í miðju. Vinstra megin fer orka inn í það: varmi, q > 0, og vinna unnin á kerfinu, w > 0. Hægra megin fer orka út: varmi, q < 0, og vinna sem kerfið vinnur, w < 0."
      columns={[
        { at: 52, name: 'orka inn' },
        { at: 268, name: 'orka út' },
      ]}
      notes={[
        { x: 56, y: 30, text: 'q > 0' },
        { x: 264, y: 30, text: 'q < 0' },
        { x: 56, y: 92, text: 'w > 0' },
        { x: 264, y: 92, text: 'w < 0' },
      ]}
      keys={[
        { color: HEAT, name: 'varmi, q' },
        { color: WORK, name: 'vinna, w' },
      ]}
    >
      <Ball x={160} y={88} r={46} color="#99f6e4" text="kerfi" textSize={18} />
      <Arrow x1={14} x2={108} y={58} color={HEAT} />
      <Arrow x1={212} x2={306} y={58} color={HEAT} />
      <Arrow x1={14} x2={108} y={120} color={WORK} />
      <Arrow x1={212} x2={306} y={120} color={WORK} />
    </CardPicture>
  );
}

/** Innri orka: eight items on the signs of q and w and on ΔU = q + w. */
export function InnriOrkaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={INNRI_ORKA_TITLE}
      total={TASKS.length}
      versions="innri-orka"
      after={() => <p className="mt-4 text-sm text-warm-700">{NEW_NUMBERS_NOTE}</p>}
      opening={(onDone) => (
        <TeachingPage
          heading="Tvær leiðir inn í kerfið og út úr því"
          onStart={onDone}
          words={
            <>
              <p>
                <strong>Innri orka</strong>, U, er öll orka sem efnin í kerfinu búa yfir. Hún er
                stundum táknuð með E. Orka fer inn í kerfið eða út úr því sem varmi, q, eða vinna,
                w:
              </p>
              <p className="text-center text-lg font-semibold text-warm-800">ΔU = q + w</p>
              <p>Formerkin miðast alltaf við kerfið:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Plús</strong> ef orka fer inn: kerfið tekur til sín varma eða umhverfið
                  vinnur vinnu á kerfinu.
                </li>
                <li>
                  <strong>Mínus</strong> ef orka fer út: kerfið gefur frá sér varma eða vinnur vinnu
                  á umhverfinu.
                </li>
              </ul>
              <InfoBox>
                Gas sem þenst út ýtir á umhverfið og vinnur þensluvinnu. Þá er w neikvætt. Ef gasinu
                er þjappað saman er w jákvætt.
              </InfoBox>
            </>
          }
          beside={<FourWays />}
        />
      )}
    >
      {(run, round) => <OneTask run={run} task={versionAt(TASKS[run.index], round)} />}
    </CountedSection>
  );
}
