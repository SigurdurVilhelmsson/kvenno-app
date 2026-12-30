import {
  ExploreOnward,
  ExplorePage,
  PredictionPage,
  Segments,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { reads } from '@shared/engine/potentials';
import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import {
  DILUTE,
  DILUTIONS,
  EMPTY,
  HALFWAY,
  METALS,
  ruleSeen,
  STODVAST_SUMMARY,
  STODVAST_TITLE,
  styrkskerReads,
  type Metal,
} from '../data/stodvast';
import { cellWords, TwoHalfCells } from './cells';
import { VoltageGraph } from './VoltageGraph';

/** Hvenær stöðvast kerið?: what concentration does to the voltage, and why a cell runs down. */
export function StodvastScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={STODVAST_TITLE}
      summary={STODVAST_SUMMARY}
      pages={[
        (next) => (
          <PredictionPage
            card={HALFWAY}
            onDone={next}
            picture={(revealed) => (
              <div className="mx-auto max-w-md phone:max-w-xs">
                <VoltageGraph asked={!revealed} />
              </div>
            )}
          />
        ),
        (next) => <Dilute onDone={next} />,
        (next) => (
          <PredictionPage
            card={EMPTY}
            onDone={next}
            picture={(revealed) => (
              <TwoHalfCells
                left="Zn"
                right="Cu"
                reading="0 V"
                clear={revealed ? 'right' : undefined}
                notes={revealed ? ['Zn²⁺', 'nær ekkert Cu²⁺'] : ['Zn²⁺', '?']}
                strips={[9, 29]}
                label={`${cellWords('Zn', 'Cu')} Mælirinn sýnir 0 V.${revealed ? ' Lausnin við koparinn er orðin litlaus.' : ''}`}
              />
            )}
          />
        ),
      ]}
    />
  );
}

function Dilute({ onDone }: { onDone: () => void }) {
  const [metal, setMetal] = useKept<Metal>('Dilute.metal', 'Cu');
  const [at, setAt] = useKept('Dilute.at', '0');
  const [seen, setSeen] = useKept<ReadonlySet<string>>('Dilute.seen', new Set(['Cu-0']));
  const found = ruleSeen(seen);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const here = DILUTIONS.find((d) => d.id === at)!;
  const reading = reads(styrkskerReads(metal, here.molar), 3);
  const show = (nextMetal: Metal, nextAt: string) => {
    setMetal(nextMetal);
    setAt(nextAt);
    setSeen((now) => new Set(now).add(`${nextMetal}-${nextAt}`));
  };
  return (
    <ExplorePage
      heading={DILUTE.heading}
      body={DILUTE.body}
      view={
        <div ref={viewRef}>
          <TwoHalfCells
            left={metal}
            right={metal}
            reading={reading}
            notes={[`${here.text} M`, '1,0 M']}
            label={`${cellWords(metal, metal)} Styrkurinn er ${here.text} M vinstra megin og 1,0 M hægra megin. Mælirinn sýnir ${reading}.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Málmur"
          options={METALS.map(({ id, text }) => ({ value: id, text }))}
          value={metal}
          onChoose={(id) => show(id, at)}
        />
        <Segments
          label="Styrkur vinstra megin (M)"
          stacked
          columns={4}
          options={DILUTIONS.map(({ id, text }) => ({ value: id, text }))}
          value={at}
          onChoose={(id) => show(metal, id)}
        />
        <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
          <caption className="pb-1 text-left font-semibold text-warm-700">
            Það sem mælirinn hefur sýnt (V)
          </caption>
          <thead>
            <tr className="text-xs text-warm-600">
              <th scope="col" className="w-14 text-left font-normal">
                Styrkur
              </th>
              {DILUTIONS.map((d) => (
                <th key={d.id} scope="col" className="font-normal">
                  {d.text} M
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METALS.map(({ id, text }) => (
              <tr key={id} className="border-t border-warm-200">
                <th scope="row" className="w-14 py-1 text-left font-semibold">
                  {text}
                </th>
                {DILUTIONS.map((d) => (
                  <td key={d.id} className="py-1">
                    {seen.has(`${id}-${d.id}`)
                      ? formatDecimal(styrkskerReads(id, d.molar), 3)
                      : '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={DILUTE.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
