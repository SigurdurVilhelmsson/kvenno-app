import {
  CLEAR_SOLUTION,
  COPPER_SOLUTION,
  ExploreOnward,
  ExplorePage,
  GalvanicCell,
  METAL_COLOR,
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
  flow,
  HAPPENS,
  KANNA_SUMMARY,
  KANNA_TITLE,
  MOLTEN,
  SALTWATER,
  SETTINGS,
  TURN,
  turnFound,
} from '../data/kanna';
import { MOLTEN_SALT, SODIUM } from './colors';
import { RafkerPicture } from './RafkerPicture';

/** Kanna: a supply turns a cell round, then two predictions with and without water. */
export function KannaScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={KANNA_TITLE}
      summary={KANNA_SUMMARY}
      pages={[
        (next) => <Turn onDone={next} />,
        (next) => (
          <PredictionPage
            card={MOLTEN}
            onDone={next}
            picture={(revealed) => (
              <RafkerPicture
                left={{
                  kind: 'carbon',
                  coat: revealed ? { color: SODIUM, thick: 6 } : undefined,
                  note: revealed ? 'Na' : '?',
                }}
                right={{ kind: 'carbon', gas: revealed ? 'Cl₂' : undefined }}
                minus="left"
                reading="5 V"
                liquid={MOLTEN_SALT}
                ions={
                  revealed
                    ? [
                        { text: 'Na⁺', to: 'left' },
                        { text: 'Cl⁻', to: 'right' },
                      ]
                    : [{ text: 'Na⁺' }, { text: 'Cl⁻' }]
                }
                electrons
                label={`Rafker með bráðnu NaCl. Rafeindum er dælt í raftroðið vinstra megin.${revealed ? ' Natríum sest á það og klórgas stígur upp við hitt.' : ''}`}
              />
            )}
          />
        ),
        (next) => (
          <PredictionPage
            card={SALTWATER}
            onDone={next}
            picture={(revealed) => (
              <RafkerPicture
                left={{
                  kind: 'carbon',
                  gas: revealed ? 'H₂' : undefined,
                  note: revealed ? 'H₂' : '?',
                }}
                right={{ kind: 'carbon', gas: revealed ? 'Cl₂' : undefined }}
                minus="left"
                reading="5 V"
                liquid={CLEAR_SOLUTION}
                ions={[{ text: 'Na⁺, Cl⁻' }, { text: 'H₂O' }]}
                electrons
                label={`Rafker með NaCl í vatni. Rafeindum er dælt í raftroðið vinstra megin.${revealed ? ' Vetnisgas stígur upp við það og klórgas við hitt.' : ''}`}
              />
            )}
          />
        ),
      ]}
    />
  );
}

const WAY = { right: 'til kopars', left: 'til sinks', none: 'kyrrar' } as const;

function Turn({ onDone }: { onDone: () => void }) {
  const [supply, setSupply] = useKept<number>('Turn.supply', 0);
  const [tried, setTried] = useKept<ReadonlySet<number>>('Turn.tried', new Set([0]));
  const found = turnFound(tried);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const way = flow(supply);
  return (
    <ExplorePage
      heading={TURN.heading}
      body={TURN.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-sm phone:max-w-[14rem]">
          <GalvanicCell
            left={{ symbol: 'Zn', metal: METAL_COLOR.Zn, solution: CLEAR_SOLUTION, note: 'Zn²⁺' }}
            right={{
              symbol: 'Cu',
              metal: METAL_COLOR.Cu,
              solution: COPPER_SOLUTION,
              note: 'Cu²⁺',
            }}
            meterName="Spennugjafi"
            reading={reads(supply, 1)}
            electrons={way}
            label={`Sinkraftroð vinstra megin og koparraftroð hægra megin. Spennugjafinn er stilltur á ${reads(supply, 1)}. ${way ? `Rafeindirnar fara ${WAY[way]}.` : 'Rafeindirnar eru kyrrar.'}`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Spenna á gjafanum (V)"
          stacked
          columns={3}
          options={SETTINGS.map((value) => ({ value, text: formatDecimal(value, 1) }))}
          value={supply as (typeof SETTINGS)[number]}
          onChoose={(value) => {
            setSupply(value);
            setTried((now) => new Set(now).add(value));
          }}
        />
        <p className="text-sm text-warm-800" role="status">
          <strong>Rafeindirnar {way ? `fara ${WAY[way]}` : 'eru kyrrar'}.</strong>{' '}
          {HAPPENS[way ?? 'none']}
        </p>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={TURN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
