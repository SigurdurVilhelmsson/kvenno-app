import {
  ExploreOnward,
  ExplorePage,
  PredictionPage,
  StepSlider,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import {
  ENDARNIR,
  FERILLINN_SUMMARY,
  FERILLINN_TITLE,
  isTopFound,
  LEITIN,
  MEASURED,
  nameOf,
  pointOf,
  START_AT,
} from '../data/ferillinn';
import type { NuclideId } from '../data/masses';
import { BindingCurve } from './BindingCurve';

/** Bindiorkuferillinn: the curve grows out of the student's own measurements. */
export function FerillinnScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={FERILLINN_TITLE}
      summary={FERILLINN_SUMMARY}
      pages={[
        (next) => <Leitin onDone={next} />,
        (next) => (
          <PredictionPage
            card={ENDARNIR}
            onDone={next}
            picture={(revealed) => (
              <div className="mx-auto max-w-lg phone:max-w-[19rem]">
                <BindingCurve
                  line
                  ways={revealed}
                  height={210}
                  marks={[{ id: 'Fe-56', text: 'Fe-56' }]}
                  label={`Ferillinn rís bratt frá léttustu kjörnunum, er hæstur við járn-56 og lækkar svo hægt til þyngstu kjarnanna.${revealed ? ' Ör sem heitir Samruni liggur upp frá vinstri endanum og ör sem heitir Klofnun upp frá þeim hægri.' : ''}`}
                />
              </div>
            )}
          />
        ),
      ]}
    />
  );
}

/** The energy a point stands for, in the unit of the axis. */
const reading = (id: NuclideId) => formatDecimal(pointOf(id).energy, 3);

function Leitin({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useKept('Leitin.at', START_AT);
  const [measured, setMeasured] = useKept<readonly NuclideId[]>('Leitin.measured', []);
  const found = isTopFound(measured);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);

  const chosen = MEASURED[at];
  const known = measured.includes(chosen);
  const highest = [...measured].sort((a, b) => pointOf(b).energy - pointOf(a).energy)[0];

  return (
    <ExplorePage
      heading={LEITIN.heading}
      body={LEITIN.body}
      view={
        <div ref={viewRef} className="mx-auto max-w-lg phone:max-w-[20rem]">
          <BindingCurve
            line={found}
            measured={measured}
            chosen={chosen}
            label={`Graf með bindiorku á hverja kjarnaeind eftir massatölu. ${measured.length === 0 ? 'Enginn kjarni hefur verið mældur.' : `Mældir kjarnar: ${measured.map((id) => `${nameOf(id)} ${reading(id)}`).join(', ')}.`}`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <StepSlider
          id="kjarni"
          name="Kjarni"
          reading={nameOf(chosen)}
          more="Þyngri kjarni"
          less="Léttari kjarni"
          value={at}
          max={MEASURED.length - 1}
          step={1}
          onChange={setAt}
        />
        <button
          type="button"
          aria-disabled={known}
          onClick={() => !known && setMeasured([...measured, chosen])}
          className="min-h-11 w-full rounded-lg border-2 border-warm-300 bg-white px-2 font-semibold text-warm-800 transition-colors hover:border-kvenno-orange aria-disabled:opacity-40 aria-disabled:hover:border-warm-300"
        >
          Mæla
        </button>
        <div className="text-sm text-warm-800" role="status">
          <p>
            <strong>{nameOf(chosen)}:</strong>{' '}
            {known ? <Unbroken text={`{${reading(chosen)} × 10⁻¹² J}`} /> : 'ekki mælt'}
          </p>
          <p>
            <strong>Hæst mælt:</strong>{' '}
            {highest ? (
              <Unbroken text={`${nameOf(highest)}, {${reading(highest)} × 10⁻¹² J}`} />
            ) : (
              '–'
            )}
          </p>
          {highest && !found && (
            <p className="text-warm-600">Gæti kjarni þar við hliðina verið hærri?</p>
          )}
        </div>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={LEITIN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
