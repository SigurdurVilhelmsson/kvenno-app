import {
  ExploreOnward,
  ExplorePage,
  NucleusKey,
  PredictionPage,
  Segments,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { longName, nuclide, type Nuclide } from '@shared/engine/nuclei';
import { useKept } from '@shared/hooks';
import { counted, formatDecimal, useIsWide } from '@shared/utils';

import {
  BELTI,
  ELEMENTS,
  KANNA_SUMMARY,
  KANNA_TITLE,
  KOLEFNI,
  NEUTRON_STEPS,
  stableWith,
  URAN,
} from '../data/kanna';
import { BETA_COLOR, KjarnaKort, WHOLE } from './KjarnaKort';
import { AlfaPicture } from './NucleusPicture';

const C14 = nuclide('C-14');
const N14 = nuclide('N-14');

/** Kanna: how many neutrons a nucleus needs, and what it does when it has the wrong number. */
export function KannaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KANNA_TITLE}
      summary={KANNA_SUMMARY}
      pages={[
        (next) => <Belti onDone={next} />,
        (next) => (
          <PredictionPage
            card={KOLEFNI}
            onDone={next}
            picture={(revealed) => (
              <KjarnaKort
                protons={[4, 10]}
                neutrons={[4, 10]}
                stepZ={1}
                stepN={1}
                height={214}
                marks={[
                  { at: C14, text: 'Kolefni-14', side: 'left' },
                  ...(revealed ? [{ at: N14, filled: true, text: 'Nitur-14' }] : []),
                ]}
                arrows={revealed ? [{ from: C14, to: N14, color: BETA_COLOR }] : []}
                label={`Kort yfir kjarna með 4 til 10 róteindir. Stöðugir kjarnar eru punktar nálægt línunni þar sem fjöldinn er jafn. Kolefni-14 er fyrir ofan þá.${revealed ? ' Ör liggur þaðan niður til hægri að nitri-14.' : ''}`}
              />
            )}
          />
        ),
        (next) => (
          <PredictionPage
            card={URAN}
            onDone={next}
            picture={(revealed) => (
              <>
                <AlfaPicture revealed={revealed} />
                <NucleusKey />
              </>
            )}
          />
        ),
      ]}
    />
  );
}

type Counts = Readonly<Record<number, number>>;
const EQUAL: Counts = Object.fromEntries(ELEMENTS.map(({ z }) => [z, z]));
const sign = (step: number) => (step > 0 ? `+${step}` : `−${-step}`);

function Belti({ onDone }: { onDone: () => void }) {
  const [z, setZ] = useKept<number>('Belti.z', ELEMENTS[0].z);
  const [counts, setCounts] = useKept('Belti.counts', EQUAL);
  /** The stable nuclei met so far. The first one of each element stands in the table. */
  const [met, setMet] = useKept<readonly Nuclide[]>('Belti.met', [{ z: 6, a: 12 }]);

  const element = ELEMENTS.find((one) => one.z === z)!;
  const n = counts[z];
  const stable = stableWith(z, n);
  const firstOf = (of: number) => met.find((one) => one.z === of);
  const found = ELEMENTS.every((one) => firstOf(one.z));
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  // Beside the controls there is room for it under the chart.
  const wide = useIsWide();

  const show = (nextZ: number, neutrons: number) => {
    setZ(nextZ);
    setCounts((now) => ({ ...now, [nextZ]: neutrons }));
    const a = nextZ + neutrons;
    if (stableWith(nextZ, neutrons)) {
      setMet((now) =>
        now.some((one) => one.z === nextZ && one.a === a) ? now : [...now, { z: nextZ, a }]
      );
    }
  };

  const table = (
    <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
      <caption className="sr-only">Stöðugir kjarnar sem þú hefur fundið</caption>
      <thead>
        <tr className="text-xs text-warm-600">
          <th scope="col" className="w-20 text-left font-normal">
            Stöðugt
          </th>
          <th scope="col" className="font-normal">
            Róteindir
          </th>
          <th scope="col" className="font-normal">
            Nifteindir
          </th>
          <th scope="col" className="font-normal">
            n/p
          </th>
        </tr>
      </thead>
      <tbody>
        {ELEMENTS.map((one) => {
          const first = firstOf(one.z);
          const has = first && first.a - one.z;
          return (
            <tr key={one.z} className="border-t border-warm-200">
              <th scope="row" className="py-0.5 text-left font-semibold">
                {one.name}
              </th>
              <td>{one.z}</td>
              <td>{has ?? '–'}</td>
              <td>{has ? formatDecimal(has / one.z, 2) : '–'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  const at = { z, a: z + n };
  const text = longName(at);
  const name = text[0].toUpperCase() + text.slice(1);
  return (
    <ExplorePage
      heading={BELTI.heading}
      body={BELTI.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-md phone:max-w-[17rem]">
          <KjarnaKort
            {...WHOLE}
            dots={found ? undefined : met}
            dotSize={found ? undefined : 3.5}
            marks={[{ at, filled: stable }]}
            label={`Kort með fjölda róteinda og nifteinda. ${name} með ${counted(z, 'róteind', 'róteindir')} og ${counted(n, 'nifteind', 'nifteindir')} er merkt og er ${stable ? 'stöðugur kjarni' : 'óstöðugur kjarni'}.${found ? ' Allir stöðugir kjarnar mynda belti sem fylgir línunni fyrst en sveigir svo upp frá henni.' : ''}`}
          />
          {wide && <div className="mt-3">{table}</div>}
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Frumefni"
          columns={4}
          stacked
          options={ELEMENTS.map(({ z: value, name: text }) => ({ value: value as number, text }))}
          value={z}
          onChoose={(value) => show(value, counts[value])}
        />
        <div role="group" aria-label="Breyta fjölda nifteinda">
          <span className="block text-sm font-semibold leading-snug text-warm-700">
            Nifteindir: {n}
          </span>
          <span className="mt-1 grid grid-cols-4 gap-1.5">
            {NEUTRON_STEPS.map((step) => (
              <button
                key={step}
                type="button"
                disabled={n + step < element.range[0] || n + step > element.range[1]}
                onClick={() => show(z, n + step)}
                className="min-h-11 rounded-lg border-2 border-warm-300 bg-white font-semibold text-warm-800 transition-colors hover:border-kvenno-orange disabled:opacity-40"
              >
                {sign(step)}
              </button>
            ))}
          </span>
        </div>
        <p className="text-sm text-warm-800" role="status">
          <strong>
            {name} er {stable ? 'stöðugt' : 'óstöðugt'}.
          </strong>{' '}
          <Unbroken text={`{n/p = ${formatDecimal(n / z, 2)}}`} />
        </p>
        {!wide && table}
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={BELTI.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
