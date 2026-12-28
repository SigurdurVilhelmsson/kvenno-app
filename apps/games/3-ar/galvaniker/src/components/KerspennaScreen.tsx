import { InfoBox, TaughtSection, type SectionProps } from '@shared/components';

import { KERSPENNA_ITEMS, KERSPENNA_TITLE } from '../data/kerspenna';

/** A formula on a line of its own, and what it is for. */
export function Formula({ children }: { children: string }) {
  return (
    <p className="rounded-lg bg-warm-50 p-2 text-center font-semibold text-warm-800">
      <span className="whitespace-nowrap">{children}</span>
    </p>
  );
}

/** 4. Kerspenna, ΔG° og K: the voltage of a cell, its energy, and how far the reaction goes. */
export function KerspennaScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={KERSPENNA_TITLE}
      heading="Þrjár tölur um sama hvarfið"
      items={KERSPENNA_ITEMS}
      words={
        <>
          <p>
            <strong>Staðalkerspennan</strong> er munurinn á raftroðunum þegar allar lausnir eru 1 M
            og gas er við 1 atm:
          </p>
          <Formula>E°ker = E°katóða − E°anóða</Formula>
          <p>
            Orkan sem kerið getur skilað fer eftir spennunni og fjölda rafeinda, n. F er hleðsla
            eins móls af rafeindum, <span className="whitespace-nowrap">96 485 C/mól</span>.
          </p>
          <Formula>ΔG° = −nFE°ker</Formula>
          <p>Jafnvægisfastinn við 25 °C fylgir líka spennunni:</p>
          <Formula>log K = nE°ker / 0,0592 V</Formula>
        </>
      }
      beside={
        <>
          <InfoBox heading="Dæmi: Zn + Cu²⁺ → Zn²⁺ + Cu" level={3}>
            <p>
              Kopar er katóða: <span className="whitespace-nowrap">0,34 − (−0,76) = 1,10 V</span>.
            </p>
            <p className="mt-1.5">
              Tvær rafeindir flytjast, svo n er 2 og ΔG° er{' '}
              <span className="whitespace-nowrap">−2 · 96 485 · 1,10 J</span>, sem er{' '}
              <span className="whitespace-nowrap">−212 kJ</span>.
            </p>
            <p className="mt-1.5">
              <span className="whitespace-nowrap">log K = 2 · 1,10 / 0,0592 = 37,2</span>, svo K er{' '}
              <span className="whitespace-nowrap">1,5 × 10³⁷</span>. Hvarfið gengur til enda.
            </p>
          </InfoBox>
          <table className="w-full text-center text-sm text-warm-800">
            <caption className="pb-1 text-left font-semibold text-warm-700">
              Formerkin fylgjast að
            </caption>
            <thead>
              <tr className="border-b border-warm-300">
                <th scope="col" className="py-1 text-left font-semibold">
                  Við staðalaðstæður
                </th>
                <th scope="col">E°ker</th>
                <th scope="col">ΔG°</th>
                <th scope="col">K</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-warm-200">
                <th scope="row" className="py-1 text-left font-normal">
                  sjálfgengt
                </th>
                <td>+</td>
                <td>−</td>
                <td>&gt; 1</td>
              </tr>
              <tr>
                <th scope="row" className="py-1 text-left font-normal">
                  ekki sjálfgengt
                </th>
                <td>−</td>
                <td>+</td>
                <td>&lt; 1</td>
              </tr>
            </tbody>
          </table>
          <InfoBox kind="watch">
            n er talið í jöfnunni eins og hún er skrifuð. Það er þáttur í ΔG° og K, en ekki í E°ker.
          </InfoBox>
        </>
      }
    />
  );
}
