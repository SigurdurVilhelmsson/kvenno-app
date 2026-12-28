import { Ball, InfoBox } from '@shared/components';

import { EA, IE1, IE_ORDER, EA_ORDER, ORKA_ITEMS, ORKA_TITLE, SC, signed } from '../data/orka';
import { COVALENT } from '../data/radii';
import { ION_RADIUS } from '../data/staerd';
import { ATOM_COLOR } from './AtomRow';
import { EnergyBars } from './EnergyBars';
import type { Pictures, SectionProps } from './ItemPractice';
import { TaughtSection } from './Teach';

const ELECTRON = '#2563eb';
const SCALE = 0.26;

/** An atom, an arrow and the ion, with the electron that leaves on the right or comes from the left. */
function Exchange({
  atom,
  ion,
  color,
  leaves,
  energy,
  label,
}: {
  atom: { name: string; pm: number };
  ion: { name: string; pm: number };
  color: string;
  leaves: boolean;
  energy: string;
  label: string;
}) {
  const y = 52;
  const [atomX, ionX, electronX] = leaves ? [58, 262, 350] : [134, 334, 40];
  const [from, to] = leaves ? [118, 200] : [190, 270];
  const plus = leaves ? 316 : 78;
  return (
    <svg
      viewBox="0 0 400 124"
      className="mx-auto block h-auto w-full lg:max-w-sm"
      role="img"
      aria-label={label}
    >
      <Ball x={atomX} y={y} r={atom.pm * SCALE} color={color} />
      <Ball x={ionX} y={y} r={ion.pm * SCALE} color={color} />
      <Ball x={electronX} y={y} r={8} color={ELECTRON} />
      <g stroke="#1c1917" strokeWidth="2" fill="none" aria-hidden="true">
        <path d={`M${from} ${y} H${to} m-8 -6 l8 6 l-8 6`} />
      </g>
      <g textAnchor="middle" fontWeight={700} fill="#1c1917" aria-hidden="true">
        <text x={(from + to) / 2} y={y - 12} fontSize={15}>
          {energy}
        </text>
        <text x={plus} y={y + 7} fontSize={20}>
          +
        </text>
        <text x={atomX} y={116} fontSize={16}>
          {atom.name}
        </text>
        <text x={ionX} y={116} fontSize={16}>
          {ion.name}
        </text>
        <text x={electronX} y={116} fontSize={16}>
          e⁻
        </text>
      </g>
    </svg>
  );
}

const PICTURES: Pictures = {
  'ie-rod': (out) =>
    out && (
      <EnergyBars
        label={`Fyrsta jónunarorka í kJ/mól: ${IE_ORDER.map((s) => `${s} ${IE1[s]}`).join(', ')}.`}
        bars={IE_ORDER.map((s) => ({ name: s, value: IE1[s], tone: 'needed' }))}
      />
    ),
  stokk: (out) =>
    out && (
      <EnergyBars
        label="Jónunarorkurnar fimm sem súlur. Súla fjórðu rafeindarinnar er um þrefalt hærri en sú þriðja."
        bars={SC.map((value, i) => ({
          name: `${i + 1}.`,
          value,
          tone: i < 3 ? 'needed' : 'core',
        }))}
      />
    ),
  'ea-rod': (out) =>
    out && (
      <EnergyBars
        label={`Rafeindasækni í kJ/mól: ${EA_ORDER.map((s) => `${s} ${signed(EA[s])}`).join(', ')}.`}
        bars={EA_ORDER.map((s) => ({
          name: s,
          value: Math.abs(EA[s]),
          text: signed(EA[s]),
          tone: 'released',
        }))}
      />
    ),
};

/** 5. Jónunarorka og rafeindasækni: an electron taken, and an electron added. */
export function OrkaScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={ORKA_TITLE}
      heading="Að missa rafeind og taka við rafeind"
      items={ORKA_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            <strong>Jónunarorka</strong> er orkan sem þarf til að fjarlægja lausustu rafeindina úr
            atómi á gasformi. Hún er alltaf jákvæð.
          </p>
          <Exchange
            atom={{ name: 'Na(g)', pm: COVALENT.Na }}
            ion={{ name: 'Na⁺(g)', pm: ION_RADIUS['Na⁺'] }}
            color={ATOM_COLOR.metal}
            leaves
            energy={`+${IE1.Na} kJ/mól`}
            label={`Natríumatóm verður að natríumjón og laus rafeind. Til þess þarf ${IE1.Na} kJ/mól.`}
          />
          <p>
            <strong>Rafeindasækni</strong> er orkubreytingin þegar atóm á gasformi tekur við
            rafeind. Hún er neikvæð þegar orka losnar.
          </p>
          <Exchange
            atom={{ name: 'Cl(g)', pm: COVALENT.Cl }}
            ion={{ name: 'Cl⁻(g)', pm: ION_RADIUS['Cl⁻'] }}
            color={ATOM_COLOR.nonmetal}
            leaves={false}
            energy={`−${Math.abs(EA.Cl)} kJ/mól`}
            label={`Klóratóm tekur við rafeind og verður að klóríðjón. Við það losna ${Math.abs(EA.Cl)} kJ/mól.`}
          />
        </>
      }
      beside={
        <>
          <InfoBox heading="Sama talan skýrir hvort tveggja" level={3}>
            <table className="w-full text-center">
              <caption className="mb-2 text-left">
                Natríum og klór eru í sömu lotu en halda misfast í rafeindir.
              </caption>
              <thead>
                <tr className="border-b border-warm-300">
                  <td />
                  <th scope="col">Na</th>
                  <th scope="col">Cl</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['Virk kjarnhleðsla', '+1', '+7'],
                    ['Jónunarorka (kJ/mól)', IE1.Na, IE1.Cl],
                    ['Rafeindasækni (kJ/mól)', signed(EA.Na), signed(EA.Cl)],
                  ] as const
                ).map(([what, na, cl]) => (
                  <tr key={what}>
                    <th scope="row" className="py-1 text-left font-normal">
                      {what}
                    </th>
                    <td className="font-bold">{na}</td>
                    <td className="font-bold">{cl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </InfoBox>
          <InfoBox kind="watch">
            Mynstrið er ekki alveg reglulegt. Þegar virka kjarnhleðslan skýrir ekki muninn á tveimur
            atómum skaltu skrifa rafeindaskipan þeirra og bera saman undirhvolfin.
          </InfoBox>
        </>
      }
    />
  );
}
