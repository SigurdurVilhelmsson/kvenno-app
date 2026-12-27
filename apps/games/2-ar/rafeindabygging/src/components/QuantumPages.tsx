import type { ReactNode } from 'react';

import { InfoBox } from '@shared/components';

import { formatQuantum } from '../utils/electrons';
import { OrbitalShapes } from './OrbitalShapes';
import { Config, L, quantumText } from './QuantumText';

const CARD =
  'bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3';

const KINDS = ['s', 'p', 'd', 'f'];

/** What each quantum number tells of an electron, and the values it may take. */
const NUMBERS: { symbol: ReactNode; name: string; tells: string; range: ReactNode }[] = [
  {
    symbol: 'n',
    name: 'Aðalskammtatalan',
    tells: 'segir í hvaða hvolfi rafeindin er.',
    range: 'Hún er 1, 2, 3 og svo framvegis.',
  },
  {
    symbol: <L />,
    name: 'Aukaskammtatalan',
    tells: 'segir í hvaða undirhvolfi rafeindin er og þar með hvernig svigrúmið er í laginu.',
    range: (
      <>
        Hún er heil tala frá 0 til <Config>n − 1</Config>. Undirhvolfið með töluna 0 heitir s, 1
        heitir p, 2 heitir d og 3 heitir f.
      </>
    ),
  },
  {
    symbol: 'mₗ',
    name: 'Segulskammtatalan',
    tells:
      'segir í hverju af svigrúmum undirhvolfsins rafeindin er, það er hvernig svigrúmið snýr.',
    range: quantumText('Hún er heil tala frá −l til +l.'),
  },
  {
    symbol: 'mₛ',
    name: 'Spunaskammtatalan',
    tells:
      'segir hver spuni rafeindarinnar er. Rafeind hegðar sér eins og agnarsmár segull, og spuninn segir hvort hann vísar upp eða niður.',
    range: 'Hún er +½ eða −½.',
  },
];

/** The subshells of one shell, worked out from n: which l, which mₗ, how many orbitals. */
function ShellTable({ n }: { n: number }) {
  return (
    <table className="w-full max-w-md text-left text-sm text-warm-800" data-shell-table={n}>
      <thead>
        <tr className="border-b-2 border-warm-300 text-warm-600">
          <th scope="col" className="py-1 pr-2 font-semibold">
            <L />
          </th>
          <th scope="col" className="py-1 pr-2 font-semibold">
            Undirhvolf
          </th>
          <th scope="col" className="py-1 pr-2 font-semibold">
            mₗ
          </th>
          <th scope="col" className="py-1 text-right font-semibold">
            Fjöldi svigrúma
          </th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: n }, (_, l) => (
          <tr key={l} className="border-b border-warm-200">
            <td className="py-1.5 pr-2">{l}</td>
            <td className="py-1.5 pr-2 font-semibold">
              {n}
              {KINDS[l]}
            </td>
            <td className="py-1.5 pr-2">
              {Array.from({ length: 2 * l + 1 }, (_, i) =>
                formatQuantum(i - l, { signed: i !== l })
              ).join(', ')}
            </td>
            <td className="py-1.5 text-right">{2 * l + 1}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Stig 1's three opening pages: what the numbers are, then the second and the third shell. */
export const QUANTUM_PAGES: readonly ReactNode[] = [
  <div key="hvad" className={CARD}>
    <h2 className="text-xl font-bold text-warm-800">Hvað eru skammtatölur?</h2>
    <p className="text-warm-700">
      Rafeindir atóms raðast í <strong>hvolf</strong>, og hvert hvolf skiptist í{' '}
      <strong>undirhvolf</strong>. Í hverju undirhvolfi er eitt eða fleiri <strong>svigrúm</strong>:
      svæði í atóminu þar sem líklegast er að finna rafeind. Hvolf eru oft teiknuð sem hringir, en
      rafeindir ganga ekki eftir hringjum.
    </p>
    <OrbitalShapes />
    <p className="text-warm-700">
      Hver rafeind hefur fjórar <strong>skammtatölur</strong>. Saman segja þær hvar í atóminu hún á
      heima, eins og heimilisfang.
    </p>
    <dl className="space-y-2">
      {NUMBERS.map(({ symbol, name, tells, range }) => (
        <div
          key={name}
          className="flex gap-3 rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-700"
        >
          <dt className="w-8 shrink-0 text-center text-xl font-bold text-warm-800">{symbol}</dt>
          <dd>
            <strong className="text-warm-800">{name}</strong> {tells}
            <span className="block">{range}</span>
          </dd>
        </div>
      ))}
    </dl>
  </div>,

  <div key="n2" className={CARD}>
    <h2 className="text-xl font-bold text-warm-800">Dæmi: annað hvolf, n = 2</h2>
    <p className="text-warm-700">
      Þegar n = 2 getur <L /> verið 0 eða 1. Hvolfið hefur því tvö undirhvolf, 2s og 2p.
    </p>
    <ShellTable n={2} />
    <p className="text-warm-700">
      Svigrúmin eru alls fjögur. Í hverju svigrúmi rúmast tvær rafeindir, önnur með mₛ = +½ og hin
      með mₛ = −½. Annað hvolf rúmar því 8 rafeindir.
    </p>
    <InfoBox kind="watch">
      <L /> er alltaf minni en n. Undirhvolfið 2d (<L /> = 2 þegar n = 2) er því ekki til.
    </InfoBox>
  </div>,

  <div key="n3" className={CARD}>
    <h2 className="text-xl font-bold text-warm-800">Dæmi: þriðja hvolf, n = 3</h2>
    <p className="text-warm-700">
      Þegar n = 3 getur <L /> verið 0, 1 eða 2. Undirhvolfin eru þrjú, 3s, 3p og 3d.
    </p>
    <ShellTable n={3} />
    <p className="text-warm-700">
      Svigrúmin eru alls 1 + 3 + 5 = 9, og hvert þeirra rúmar tvær rafeindir. Þriðja hvolf rúmar því
      18 rafeindir.
    </p>
    <InfoBox kind="remember">
      <ul className="space-y-1">
        <li>
          <L /> er frá 0 til n − 1.
        </li>
        <li>{quantumText('mₗ er frá −l til +l.')}</li>
        <li>mₛ er +½ eða −½.</li>
      </ul>
    </InfoBox>
  </div>,
];
