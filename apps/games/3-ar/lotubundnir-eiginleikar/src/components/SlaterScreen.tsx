import { InfoBox } from '@shared/components';

import { COVALENT } from '../data/radii';
import { PLACES, SLATER_ITEMS, SLATER_TITLE, two } from '../data/slater';
import {
  atom,
  protons,
  screenedBy,
  screening,
  SCREENS,
  simpleCount,
  slater,
} from '../engine/kjarnhledsla';
import { ATOM_COLOR, AtomRow } from './AtomRow';
import type { Pictures, SectionProps } from './ItemPractice';
import { TaughtSection } from './Teach';

const F = atom('F');
const COUNTS = screening(F);
const S = screenedBy(COUNTS);

const PICTURES: Pictures = {
  takmork: () => (
    <AtomRow
      label="Kalíumatóm er breiðara en natríumatóm."
      balls={[
        { name: 'Na', pm: COVALENT.Na, color: ATOM_COLOR.metal },
        { name: 'K', pm: COVALENT.K, color: ATOM_COLOR.metal },
      ]}
      scale={0.24}
    />
  ),
};

/** 2. Regla Slaters: how much each other electron screens, by the shell it is in. */
export function SlaterScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={SLATER_TITLE}
      heading="Rafeindir skerma mismikið"
      items={SLATER_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Einfalda aðferðin lætur hverja kjarnarafeind vega upp heila róteind og rafeindir á sama
            hvolfi ekkert. Hvorugt er alveg rétt. Í <strong>reglu Slaters</strong> fær hver rafeind
            tölu eftir því hvar hún er, séð frá rafeindinni sem reiknað er fyrir:
          </p>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-warm-300 text-sm text-warm-600">
                <th className="py-1 font-semibold">Hinar rafeindirnar</th>
                <th className="py-1 text-right font-semibold">Hver skermar</th>
              </tr>
            </thead>
            <tbody>
              {PLACES.map(({ id, name }) => (
                <tr key={id} className="border-b border-warm-200">
                  <td className="py-1.5">{name}</td>
                  <td className="py-1.5 text-right font-bold text-warm-800">{two(SCREENS[id])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Summan er <strong>skermunin S</strong>, og virk kjarnhleðsla er{' '}
            <span className="whitespace-nowrap font-semibold text-warm-800">róteindir − S</span>.
          </p>
        </>
      }
      beside={
        <>
          <InfoBox heading="Dæmi: flúor (F)" level={3}>
            <p>
              Rafeindaskipanin er <span className="whitespace-nowrap">1s² 2s² 2p⁵</span>, og reiknað
              er fyrir eina rafeind á öðru hvolfi.
            </p>
            <dl className="my-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
              <dt>{COUNTS.same} aðrar á sama hvolfi</dt>
              <dd className="whitespace-nowrap text-right">
                {COUNTS.same} · {two(SCREENS.same)} = {two(COUNTS.same * SCREENS.same)}
              </dd>
              <dt>{COUNTS.next} á næsta hvolfi fyrir innan</dt>
              <dd className="whitespace-nowrap text-right">
                {COUNTS.next} · {two(SCREENS.next)} = {two(COUNTS.next * SCREENS.next)}
              </dd>
              <dt>Skermunin S</dt>
              <dd className="whitespace-nowrap text-right font-semibold">{two(S)}</dd>
              <dt>Virk kjarnhleðsla</dt>
              <dd className="whitespace-nowrap text-right font-semibold">
                {protons(F)} − {two(S)} = {two(slater(F))}
              </dd>
            </dl>
            <p>Einfalda aðferðin gefur {simpleCount(F)}.</p>
          </InfoBox>
          <InfoBox kind="watch">
            Rafeindin skermar ekki sjálfa sig. Á ysta hvolfi flúors eru sjö rafeindir, en aðeins sex
            eru taldar.
          </InfoBox>
        </>
      }
    />
  );
}
