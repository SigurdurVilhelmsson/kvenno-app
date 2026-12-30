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
import { volts } from '@shared/engine/potentials';
import { useKept } from '@shared/hooks';

import { KANNA_SUMMARY, KANNA_TITLE, MASS, RUNGS, SUM, ZERO, ZEROS_TO_TRY } from '../data/kanna';
import { type HalfId } from '../engine/ker';
import { cellWords, TwoHalfCells } from './cells';
import { gapText, Ladder, seenFrom } from './Ladder';

/** Kanna: two voltages add up to a third, a zero is chosen, and one electrode wears away. */
export function KannaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KANNA_TITLE}
      summary={KANNA_SUMMARY}
      pages={[
        (next) => (
          <PredictionPage
            card={SUM}
            onDone={next}
            picture={(revealed) => (
              <div className="mx-auto max-w-md phone:max-w-xs">
                <Ladder
                  height={190}
                  rungs={['Ag', 'Cu', 'Zn']}
                  gaps={[
                    { from: 'Ag', to: 'Cu', text: gapText('Ag', 'Cu') },
                    { from: 'Cu', to: 'Zn', text: gapText('Cu', 'Zn') },
                    { from: 'Ag', to: 'Zn', text: revealed ? gapText('Ag', 'Zn') : null },
                  ]}
                  label={`Stigi með þremur þrepum: sink neðst, kopar 1,10 V ofar og silfur 0,46 V fyrir ofan kopar. Bilið frá sinki til silfurs er ${revealed ? '1,56 V' : 'ekki gefið'}.`}
                />
              </div>
            )}
          />
        ),
        (next) => <ZeroSearch onDone={next} />,
        (next) => (
          <PredictionPage
            card={MASS}
            onDone={next}
            picture={(revealed) => (
              <TwoHalfCells
                left="Zn"
                right="Cu"
                reading="1,10 V"
                electrons={revealed ? 'right' : undefined}
                strips={revealed ? [9, 29] : undefined}
                label={`${cellWords('Zn', 'Cu')} ${
                  revealed
                    ? 'Sinkið er orðið þunnt og koparinn þykkur. Rafeindirnar fara frá sinki til kopars.'
                    : 'Raftroðin eru jafnþykk.'
                }`}
              />
            )}
          />
        ),
      ]}
    />
  );
}

function ZeroSearch({ onDone }: { onDone: () => void }) {
  const [zero, setZero] = useKept<HalfId | null>('ZeroSearch.zero', null);
  const [tried, setTried] = useKept<ReadonlySet<HalfId>>('ZeroSearch.tried', new Set());
  const found = tried.size >= ZEROS_TO_TRY && tried.has('H2');
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  return (
    <ExplorePage
      heading={ZERO.heading}
      body={ZERO.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-md phone:max-w-xs">
          <Ladder
            rungs={RUNGS}
            zero={zero ?? undefined}
            gaps={RUNGS.slice(0, -1).map((id, i) => ({
              from: id,
              to: RUNGS[i + 1],
              text: gapText(id, RUNGS[i + 1]),
            }))}
            label={
              zero === null
                ? 'Stigi með fjórum þrepum: silfur efst, svo kopar, vetni og sink. Ekkert þeirra hefur fengið tölu.'
                : `Stigi með fjórum þrepum. ${RUNGS.map((id) => `${NAME[id]} ${gapNumber(id, zero)}`).join(', ')}.`
            }
          />
        </div>
      }
    >
      <div className="mt-3 phone:mt-2">
        <Segments
          label="Hálfkerið sem fær núllið"
          stacked
          columns={4}
          options={RUNGS.map((id) => ({ value: id, text: NAME[id]! }))}
          value={zero}
          onChoose={(id) => {
            setZero(id);
            setTried((now) => new Set(now).add(id));
          }}
        />
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={ZERO.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

const NAME: Partial<Record<HalfId, string>> = {
  Ag: 'Silfur',
  Cu: 'Kopar',
  H2: 'Vetni',
  Zn: 'Sink',
};
const gapNumber = (id: HalfId, zero: HalfId) => volts(seenFrom(id, zero));
