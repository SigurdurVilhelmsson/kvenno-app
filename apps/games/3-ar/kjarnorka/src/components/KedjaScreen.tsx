import {
  ExploreOnward,
  ExplorePage,
  Segments,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';

import {
  AMOUNTS,
  FATES,
  fateOf,
  FISSIONS,
  GOAL,
  hitsAt,
  isSteady,
  KEDJA_SUMMARY,
  KEDJA_TITLE,
  LIMIT,
  MAGN,
  NEUTRONS,
  nextPower,
  RODS,
  roundsAt,
  START_POWER,
  START_RODS,
  STEADY_FOR,
  steadyFor,
  STYRING,
} from '../data/kedja';
import { AflGraf } from './AflGraf';
import { MoliPicture } from './MoliPicture';

/** Keðjuhvarfið: how much fuel keeps it going, and how the rods hold it steady. */
export function KedjaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KEDJA_TITLE}
      summary={KEDJA_SUMMARY}
      pages={[(next) => <Magn onDone={next} />, (next) => <Styring onDone={next} />]}
    />
  );
}

const EACH = Array.from({ length: AMOUNTS }, (_, i) => i + 1);

function Magn({ onDone }: { onDone: () => void }) {
  const [amount, setAmount] = useKept('Magn.amount', 1);
  const [seen, setSeen] = useKept<readonly number[]>('Magn.seen', [1]);
  const fates = new Set(seen.map((one) => fateOf(hitsAt(one))));
  const found = fates.size === Object.keys(FATES).length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const hits = hitsAt(amount);
  const rounds = roundsAt(hits);
  return (
    <ExplorePage
      heading={MAGN.heading}
      body={MAGN.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[20rem]">
          <MoliPicture
            amount={amount}
            hits={hits}
            rounds={rounds}
            label={`Moli af úrani-235 af stærð ${amount}. Af ${NEUTRONS} nifteindum kljúfa ${hits} nýjan kjarna og ${NEUTRONS - hits} sleppa út. Klofnanir í fimm umferðum: ${rounds.join(', ')}.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Stærð molans"
          columns={5}
          options={EACH.map((value) => ({ value, text: String(value) }))}
          value={amount}
          onChoose={(value) => {
            setAmount(value);
            if (!seen.includes(value)) setSeen([...seen, value]);
          }}
        />
        <p className="text-sm text-warm-800" role="status">
          Úr {FISSIONS} klofnunum koma {NEUTRONS} nifteindir.{' '}
          <strong>
            {hits} þeirra {hits === 1 ? 'klýfur' : 'kljúfa'} nýjan kjarna
          </strong>{' '}
          og {NEUTRONS - hits} sleppa út.
        </p>
        <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
          <caption className="sr-only">Hvað verður um keðjuhvarfið</caption>
          <tbody>
            <tr className="text-xs text-warm-600">
              <th scope="row" className="w-[4.25rem] text-left font-normal">
                Stærð
              </th>
              {EACH.map((value) => (
                <td key={value}>{value}</td>
              ))}
            </tr>
            <tr className="border-t border-warm-200">
              <th scope="row" className="py-0.5 text-left font-semibold">
                Hvarfið
              </th>
              {EACH.map((value) => (
                <td key={value} className="align-top font-bold leading-tight phone:text-xs">
                  {seen.includes(value) ? FATES[fateOf(hitsAt(value))] : '–'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={MAGN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Styring({ onDone }: { onDone: () => void }) {
  const [rods, setRods] = useKept('Styring.rods', START_RODS);
  const [powers, setPowers] = useKept<readonly number[]>('Styring.powers', [START_POWER]);
  /** The safety system went off at the last step. */
  const [tripped, setTripped] = useKept('Styring.tripped', false);
  const [found, setFound] = useKept('Styring.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const now = powers.at(-1)!;
  const steady = steadyFor(powers);
  const wait = () => {
    const power = nextPower(now, rods);
    const next = [...powers, power];
    setPowers(next);
    setTripped(power > LIMIT);
    if (power > LIMIT) setRods(RODS);
    if (isSteady(next)) setFound(true);
  };

  return (
    <ExplorePage
      heading={STYRING.heading}
      body={STYRING.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[20rem]">
          <AflGraf
            rods={rods}
            powers={powers}
            label={`Kjarnaofn með ${rods} af ${RODS} hemilstöngum inni. Aflið í síðustu skrefum: ${powers.slice(-6).join(', ')} MW.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Stangir inni"
          columns={5}
          options={Array.from({ length: RODS + 1 }, (_, value) => ({
            value,
            text: String(value),
          }))}
          value={rods}
          onChoose={(value) => {
            setRods(value);
            setTripped(false);
          }}
        />
        <button
          type="button"
          onClick={wait}
          className="min-h-11 w-full rounded-lg border-2 border-warm-300 bg-white px-2 font-semibold text-warm-800 transition-colors hover:border-kvenno-orange"
        >
          Bíða eitt skref
        </button>
        <p className="min-h-[2lh] text-sm text-warm-800" role="status">
          <strong className="whitespace-nowrap">Aflið er {now} MW.</strong>{' '}
          {tripped
            ? `Það fór yfir ${LIMIT} MW og öryggiskerfið ýtti öllum stöngunum inn.`
            : now < GOAL
              ? `Markið er ${GOAL} MW.`
              : `Jafnt í ${Math.min(steady, STEADY_FOR)} af ${STEADY_FOR} skrefum.`}
        </p>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={STYRING.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
