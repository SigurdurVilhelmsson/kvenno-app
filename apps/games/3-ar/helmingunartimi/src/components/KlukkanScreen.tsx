import {
  Becomes,
  CardPicture,
  ExploreOnward,
  ExplorePage,
  PredictionPage,
  StepSlider,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { counted, countForm, formatDecimal } from '@shared/utils';

import {
  ATOMS,
  CRYSTALS,
  EARLY_LEAD,
  HALF,
  KLUKKAN_SUMMARY,
  KLUKKAN_TITLE,
  LEIT,
  matches,
  NOW_URANIUM,
  TIME_END,
  TIME_STEP,
  UPPHAFSBLY,
  uraniumAt,
  type CrystalId,
} from '../data/klukkan';
import { ageOfRock } from '../engine/sundrun';
import { BergKristall, CRYSTAL_KEYS, CRYSTAL_SIZE } from './BergKristall';

/** Klukkan í berginu: how much lead stands for how much time, and what sets the clock wrong. */
export function KlukkanScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KLUKKAN_TITLE}
      summary={KLUKKAN_SUMMARY}
      pages={[
        (next) => <Leit onDone={next} />,
        (next) => (
          <PredictionPage
            card={UPPHAFSBLY}
            onDone={next}
            picture={(revealed) => <UpphafsblyPicture revealed={revealed} />}
          />
        ),
      ]}
    />
  );
}

const ages = (value: number) => formatDecimal(value, 1);

function Leit({ onDone }: { onDone: () => void }) {
  const [time, setTime] = useKept('Leit.time', 0);
  const [found, setFound] = useKept<Partial<Record<CrystalId, number>>>('Leit.found', {});
  const all = CRYSTALS.every(({ id }) => found[id] !== undefined);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(all, false);

  const uranium = uraniumAt(time);
  const lead = ATOMS - uranium;
  const like = CRYSTALS.find(({ ratio }) => matches(time, ratio));
  const set = (value: number) => {
    setTime(value);
    const hit = CRYSTALS.find(({ ratio }) => matches(value, ratio));
    if (hit && found[hit.id] === undefined) setFound({ ...found, [hit.id]: value });
  };

  return (
    <ExplorePage
      heading={LEIT.heading}
      body={LEIT.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-[17rem] phone:max-w-[12.5rem]">
          <CardPicture
            width={CRYSTAL_SIZE}
            height={CRYSTAL_SIZE}
            label={`Kristall með ${counted(uranium, 'úranatómi', 'úranatómum')} og ${counted(lead, 'blýatómi', 'blýatómum')}.`}
            keys={CRYSTAL_KEYS}
          >
            <BergKristall lead={lead} />
          </CardPicture>
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <StepSlider
          id="aldur"
          name="Aldur"
          reading={`${ages(time)} ${countForm(Math.round(time * 10) / 10, 'milljarður', 'milljarðar')} ára`}
          more="Láta tímann líða"
          less="Fara aftur í tímann"
          value={time}
          max={TIME_END}
          step={TIME_STEP}
          onChange={set}
        />
        <p className="text-sm text-warm-800" role="status">
          <strong>
            {uranium} úran og {lead} blý.
          </strong>{' '}
          {like && <span className="whitespace-nowrap">Eins og kristall {like.id}.</span>}
        </p>
        <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
          <caption className="sr-only">Kristallarnir þrír og aldur þeirra</caption>
          <thead>
            <tr className="text-xs text-warm-600">
              <th scope="col" className="w-16 text-left font-normal">
                Kristall
              </th>
              <th scope="col" className="font-normal">
                Blý á hvert úran
              </th>
              <th scope="col" className="font-normal">
                Milljarðar ára
              </th>
            </tr>
          </thead>
          <tbody>
            {CRYSTALS.map(({ id, ratio }) => {
              const age = found[id];
              return (
                <tr key={id} className="border-t border-warm-200">
                  <th scope="row" className="py-0.5 text-left font-semibold">
                    {id}
                  </th>
                  <td>{ratio}</td>
                  <td className="font-bold">{age === undefined ? '–' : ages(age)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {all && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={LEIT.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** One half-life since the crystal formed with some lead in it, and the age that gives. */
function UpphafsblyPicture({ revealed }: { revealed: boolean }) {
  const real = HALF;
  const read = ageOfRock(NOW_URANIUM, ATOMS - NOW_URANIUM, HALF);
  const scale = 0.62;
  const size = CRYSTAL_SIZE * scale;
  const [left, right] = [90, 270];
  const crystal = (at: number, lead: number) => (
    <g transform={`translate(${at - size / 2} 2) scale(${scale})`}>
      <BergKristall lead={lead} />
    </g>
  );
  return (
    <div className="mx-auto max-w-sm phone:max-w-[17rem]">
      <CardPicture
        width={360}
        height={size + 4}
        label={`Kristallinn í upphafi með ${ATOMS - EARLY_LEAD} úranatómum og ${EARLY_LEAD} blýatómum, og nú, ${ages(real)} milljörðum ára síðar, með ${NOW_URANIUM} úranatómum og ${ATOMS - NOW_URANIUM} blýatómum. ${revealed ? `Reiknaður aldur er ${ages(read)} milljarðar ára.` : 'Reiknaði aldurinn er það sem spurt er um.'}`}
        columns={[
          { at: left, name: 'Í upphafi', value: `${EARLY_LEAD} blý` },
          { at: right, name: 'Nú', value: `${ATOMS - NOW_URANIUM} blý` },
        ]}
        keys={CRYSTAL_KEYS}
      >
        {crystal(left, EARLY_LEAD)}
        <Becomes x={180} y={size / 2} length={40} />
        {crystal(right, ATOMS - NOW_URANIUM)}
      </CardPicture>
      <p className="mt-1 text-center text-sm text-warm-800 phone:text-xs">
        <span className="block">
          Liðin eru <strong>{ages(real)} milljarðar ára</strong>.
        </span>
        Reiknaður aldur:{' '}
        <strong className={revealed ? undefined : 'text-kvenno-orange-700'}>
          {revealed ? `${ages(read)} milljarðar ára` : '?'}
        </strong>
      </p>
    </div>
  );
}
