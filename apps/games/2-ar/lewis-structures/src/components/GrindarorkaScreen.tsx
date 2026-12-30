import { InfoBox } from '@shared/components';
import {
  CountedSection,
  OneTask,
  TeachingPage,
  anyTask,
  blanksTask,
  choiceTask,
  type SectionProps,
} from '@shared/components/Sections';

import { GRINDARORKA_ITEMS, GRINDARORKA_TITLE } from '../data/grindarorka';
import { LatticeApart } from './TengiMyndir';

const TASKS = GRINDARORKA_ITEMS.map((one) =>
  one.kind === 'blanks' ? anyTask(blanksTask(one.item)) : anyTask(choiceTask(one.item))
);

/** Grindarorka: six items on what it is, its equation and what decides its size. */
export function GrindarorkaScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={GRINDARORKA_TITLE}
      total={TASKS.length}
      opening={(onDone) => (
        <TeachingPage
          heading="Hve fast halda jónirnar saman?"
          onStart={onDone}
          words={
            <>
              <p>
                Í föstu jónaefni raðast jákvæðar og neikvæðar jónir í grind. Grindarorkan er orkan
                sem þarf til að sundra einu móli af efninu í jónir á gasformi:
              </p>
              <p className="text-center font-semibold text-warm-800">
                <span className="block whitespace-nowrap">NaCl(s) → Na⁺(g) + Cl⁻(g)</span>
                <span className="block whitespace-nowrap">ΔH = 769 kJ</span>
              </p>
              <p>Tvennt ræður mestu um stærð hennar:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Hleðsla jónanna.</strong> Meiri hleðsla gefur meiri grindarorku.
                </li>
                <li>
                  <strong>Fjarlægðin milli jónanna.</strong> Minni jónir komast nær hver annarri og
                  grindarorkan verður meiri.
                </li>
              </ul>
              <InfoBox>
                Sumar bækur sýna ferlið í hina áttina, þegar jónirnar mynda grind. Þá losnar jafn
                mikil orka og gildið er neikvætt.
              </InfoBox>
            </>
          }
          beside={<LatticeApart />}
        />
      )}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
