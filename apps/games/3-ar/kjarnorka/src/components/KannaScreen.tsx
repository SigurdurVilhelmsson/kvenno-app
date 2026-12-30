import {
  Ball,
  Becomes,
  CardPicture,
  ExploreOnward,
  ExplorePage,
  NEUTRON_COLOR,
  Nucleus,
  NucleusKey,
  NuclideText,
  PredictionPage,
  PROTON_COLOR,
  Segments,
  SmallMolecule,
  Unbroken,
  UncountedPages,
  Unknown,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { neutrons as neutronsOf, nuclide, written } from '@shared/engine/nuclei';
import { useKept } from '@shared/hooks';
import { counted, formatScientific, printDecimal, useIsWide } from '@shared/utils';

import { nameOf } from '../data/ferillinn';
import {
  BRUNI,
  HVERT,
  KANNA_SUMMARY,
  KANNA_TITLE,
  matches,
  METHANE_AND_OXYGEN,
  METHANE_LOSS,
  missing,
  MOST,
  pileMass,
  VOGIN,
  WEIGHED,
  type Weighed,
} from '../data/kanna';
import { looseMass, nuclearMass } from '../engine/orka';
import { Balance } from './Balance';
import { Energy } from './Energy';

/** Kanna: loose particles against the nucleus they make, and where the missing mass went. */
export function KannaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KANNA_TITLE}
      summary={KANNA_SUMMARY}
      pages={[
        (next) => <Vogin onDone={next} />,
        (next) => (
          <PredictionPage
            card={HVERT}
            onDone={next}
            picture={(revealed) => <HeliumPicture revealed={revealed} />}
          />
        ),
        (next) => (
          <PredictionPage
            card={BRUNI}
            onDone={next}
            picture={(revealed) => <MethanePicture revealed={revealed} />}
          />
        ),
      ]}
    />
  );
}

const amu = (mass: number) => printDecimal(mass, 4);

/** Degrees the beam leans to the loose particles. A small difference is drawn far too large. */
function tiltOf(difference: number): number {
  const size = Math.abs(difference) < 0.5 ? 5 : Math.min(14, 9 + Math.abs(difference));
  return Math.sign(difference) * size;
}

function Vogin({ onDone }: { onDone: () => void }) {
  const [id, setId] = useKept<Weighed>('Vogin.id', WEIGHED[0]);
  const [protons, setProtons] = useKept('Vogin.protons', 0);
  const [neutrons, setNeutrons] = useKept('Vogin.neutrons', 0);
  const [done, setDone] = useKept<readonly Weighed[]>('Vogin.done', []);
  const found = done.length === WEIGHED.length;
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const set = (nucleus: Weighed, p: number, n: number) => {
    setId(nucleus);
    setProtons(p);
    setNeutrons(n);
    if (matches(nucleus, p, n) && !done.includes(nucleus)) setDone([...done, nucleus]);
  };
  const wide = useIsWide();
  const same = matches(id, protons, neutrons);
  const nucleus = { protons: nuclide(id).z, neutrons: neutronsOf(id) };

  const table = (
    <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
      <caption className="sr-only">Massi í amu</caption>
      <thead>
        <tr className="text-xs text-warm-600">
          <th scope="col" className="w-[5.5rem] text-left font-normal">
            Massi (amu)
          </th>
          <th scope="col" className="font-normal">
            Lausar
          </th>
          <th scope="col" className="font-normal">
            Kjarninn
          </th>
          <th scope="col" className="font-normal">
            Munur
          </th>
        </tr>
      </thead>
      <tbody>
        {WEIGHED.map((one) => {
          const known = done.includes(one);
          return (
            <tr key={one} className="border-t border-warm-200">
              <th scope="row" className="py-0.5 text-left font-semibold">
                {nameOf(one)}
              </th>
              <td>{known ? amu(looseMass(one)) : '–'}</td>
              <td>{known ? amu(nuclearMass(one)) : '–'}</td>
              <td className="font-bold">{known ? amu(missing(one)) : '–'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <ExplorePage
      heading={VOGIN.heading}
      body={VOGIN.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[18rem]">
          <Balance
            protons={protons}
            neutrons={neutrons}
            nucleus={nucleus}
            tilt={tiltOf(pileMass(protons, neutrons) - nuclearMass(id))}
            label={`Vog með ${counted(protons, 'róteind', 'róteindum')} og ${counted(neutrons, 'nifteind', 'nifteindum')} vinstra megin og kjarna hægra megin, ${nameOf(id)}. ${pileMass(protons, neutrons) > nuclearMass(id) ? 'Lausu eindirnar eru þyngri.' : 'Kjarninn er þyngri.'}`}
          />
          <p
            className="grid grid-cols-2 text-center text-sm leading-tight text-warm-800 phone:text-xs"
            aria-hidden="true"
          >
            <span className="self-center">Lausar eindir</span>
            <span className="text-lg font-semibold phone:text-base">
              <NuclideText text={written(id)} />
            </span>
          </p>
          <NucleusKey />
          {wide && <div className="mt-3">{table}</div>}
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Kjarni"
          columns={3}
          options={WEIGHED.map((value) => ({ value: value as Weighed, text: value }))}
          value={id}
          onChoose={(value) => set(value, 0, 0)}
        />
        <div className="grid grid-cols-2 gap-2">
          <Count name="Róteindir" value={protons} onChange={(to) => set(id, to, neutrons)} />
          <Count name="Nifteindir" value={neutrons} onChange={(to) => set(id, protons, to)} />
        </div>
        <p className="text-sm text-warm-800" role="status">
          {same ? (
            <>
              <strong>Jafnmargar eindir og í kjarnanum.</strong> Lausu eindirnar eru þyngri. Hallinn
              er ýktur.
            </>
          ) : (
            'Eindirnar eru ekki þær sömu og í kjarnanum.'
          )}
        </p>
        {!wide && table}
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={VOGIN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

/** One kind of particle on the pan, one more or one fewer. */
function Count({
  name,
  value,
  onChange,
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const button = (text: string, label: string, to: number) => {
    const off = to < 0 || to > MOST;
    return (
      <button
        type="button"
        aria-label={label}
        aria-disabled={off}
        onClick={() => !off && onChange(to)}
        className="h-11 w-11 shrink-0 rounded-lg border-2 border-warm-300 bg-white text-xl font-bold text-warm-800 hover:border-warm-500 aria-disabled:opacity-40 aria-disabled:hover:border-warm-300"
      >
        {text}
      </button>
    );
  };
  return (
    <div role="group" aria-label={name}>
      <span className="block text-center text-sm font-semibold leading-snug text-warm-700">
        {name}
      </span>
      <div className="mt-1 flex items-center justify-center gap-2">
        {button('−', `${name}, einni færri`, value - 1)}
        <span className="w-6 text-center text-lg font-bold text-warm-900">{value}</span>
        {button('+', `${name}, einni fleiri`, value + 1)}
      </div>
    </div>
  );
}

/** Four loose particles become a helium nucleus, and what else there is. */
function HeliumPicture({ revealed }: { revealed: boolean }) {
  const [loose, whole] = [looseMass('He-4'), nuclearMass('He-4')];
  return (
    <div className="mx-auto max-w-sm phone:max-w-[18rem]">
      <CardPicture
        width={360}
        height={84}
        label={`Tvær lausar róteindir og tvær lausar nifteindir vega ${amu(loose)} amu. Þær verða að helíumkjarna sem vegur ${amu(whole)} amu${revealed ? ' og að orku.' : '. Spurt er hvað varð um massann sem vantar.'}`}
        columns={[
          { at: 62, name: 'Lausar eindir', value: `${amu(loose)} amu` },
          { at: 206, name: 'Helíumkjarni', value: `${amu(whole)} amu` },
          { at: 312, name: 'Munurinn', value: revealed ? 'orka' : '?', asked: !revealed },
        ]}
      >
        {(
          [
            [34, 26, PROTON_COLOR],
            [88, 20, NEUTRON_COLOR],
            [42, 66, NEUTRON_COLOR],
            [94, 62, PROTON_COLOR],
          ] as const
        ).map(([x, y, color]) => (
          <Ball key={`${x}`} x={x} y={y} r={11} color={color} />
        ))}
        <Becomes x={140} y={42} length={36} />
        <Nucleus x={206} y={42} protons={2} neutrons={2} r={11} />
        <path
          d="M253 42 H267 M260 35 V49"
          stroke="#7a7168"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {revealed ? <Energy x={312} y={42} r={30} /> : <Unknown x={312} y={42} size={52} />}
      </CardPicture>
    </div>
  );
}

/** Methane burning, with what each side weighs. */
function MethanePicture({ revealed }: { revealed: boolean }) {
  const before = printDecimal(METHANE_AND_OXYGEN, 2);
  return (
    <div className="mx-auto max-w-sm phone:max-w-[18rem]">
      <CardPicture
        width={360}
        height={84}
        label={`Ein metansameind og tvær súrefnissameindir verða að koldíoxíði og tveimur vatnssameindum. Hvarfefnin vega ${before} g. ${revealed ? 'Myndefnin eru örlítið léttari.' : 'Massi myndefnanna er það sem spurt er um.'}`}
        columns={[
          { at: 86, name: 'Metan og súrefni', value: `${before} g` },
          {
            at: 280,
            name: 'Koldíoxíð og vatn',
            value: revealed ? `${formatScientific(METHANE_LOSS, 2)} g minna` : '?',
            asked: !revealed,
          },
        ]}
      >
        <SmallMolecule name="CH4" x={40} y={42} scale={2.3} />
        <SmallMolecule name="O2" x={118} y={22} scale={2.3} />
        <SmallMolecule name="O2" x={118} y={62} scale={2.3} />
        <Becomes x={183} y={42} length={36} />
        <SmallMolecule name="CO2" x={250} y={42} scale={2.3} />
        <SmallMolecule name="H2O" x={324} y={22} scale={2.3} />
        <SmallMolecule name="H2O" x={324} y={62} scale={2.3} />
      </CardPicture>
    </div>
  );
}
