import {
  CLEAR_SOLUTION,
  ExploreOnward,
  ExplorePage,
  METAL_COLOR,
  PredictionPage,
  Segments,
  Unbroken,
  UncountedPages,
  useExploreOnward,
  type UncountedProps,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import {
  CURRENTS,
  MASSI_SUMMARY,
  MASSI_TITLE,
  MINUTES,
  runId,
  sameMassSeen,
  SERIES,
  SILFRUN,
  silver,
  type Current,
  type Minutes,
} from '../data/massi';
import { RafkerPicture, SeriesPicture } from './RafkerPicture';

/** Hvað ræður massanum?: current and time against the silver on a spoon, then two in a row. */
export function MassiScreen(props: UncountedProps) {
  return (
    <UncountedPages
      {...props}
      title={MASSI_TITLE}
      summary={MASSI_SUMMARY}
      pages={[
        (next) => <Silver onDone={next} />,
        (next) => (
          <PredictionPage
            card={SERIES}
            onDone={next}
            picture={(revealed) => (
              <SeriesPicture
                answer={revealed ? '0,05 mól' : null}
                label={`Tvö ker á sama vír, annað með Ag⁺ og hitt með Cu²⁺. Á fyrri katóðunni eru 0,10 mól af silfri og á þeirri seinni ${revealed ? '0,05 mól' : 'óþekkt magn'} af kopar.`}
              />
            )}
          />
        ),
      ]}
    />
  );
}

function Silver({ onDone }: { onDone: () => void }) {
  const [amps, setAmps] = useKept<Current>('Silver.amps', 1);
  const [minutes, setMinutes] = useKept<Minutes>('Silver.minutes', 10);
  const [seen, setSeen] = useKept<ReadonlySet<string>>('Silver.seen', new Set([runId(1, 10)]));
  const found = sameMassSeen(seen);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const grams = silver(amps, minutes);
  const show = (nextAmps: Current, nextMinutes: Minutes) => {
    setAmps(nextAmps);
    setMinutes(nextMinutes);
    setSeen((now) => new Set(now).add(runId(nextAmps, nextMinutes)));
  };
  return (
    <ExplorePage
      heading={SILFRUN.heading}
      body={SILFRUN.body}
      view={
        <div ref={viewRef}>
          <RafkerPicture
            left={{
              kind: 'spoon',
              coat: { color: METAL_COLOR.Ag, thick: 0.8 + grams * 0.65 },
              note: `${formatDecimal(grams, 2)} g`,
            }}
            right={{ metal: 'Ag', symbol: 'Ag', strip: 24 - grams }}
            minus="left"
            signs
            electrons
            reading={`${amps} A`}
            liquid={CLEAR_SOLUTION}
            ions={[{ text: 'Ag⁺' }]}
            label={`Skeið tengd við mínus í lausn með Ag⁺ og silfurraftroð við plús. Straumurinn er ${amps} A í ${minutes} mínútur og á skeiðinni eru ${formatDecimal(grams, 2)} g af silfri.`}
          />
        </div>
      }
    >
      <div className="mt-3 space-y-2 phone:mt-2">
        <Segments
          label="Straumur"
          options={CURRENTS.map((value) => ({ value, text: `${value} A` }))}
          value={amps}
          onChoose={(value) => show(value, minutes)}
        />
        <Segments
          label="Tími"
          options={MINUTES.map((value) => ({ value, text: `${value} mín` }))}
          value={minutes}
          onChoose={(value) => show(amps, value)}
        />
        <table className="w-full table-fixed text-center text-sm text-warm-800" data-readings>
          <caption className="pb-1 text-left font-semibold text-warm-700">
            Silfur á skeiðinni (g)
          </caption>
          <thead>
            <tr className="text-xs text-warm-600">
              <th scope="col" className="w-16 text-left font-normal">
                Straumur
              </th>
              {MINUTES.map((t) => (
                <th key={t} scope="col" className="font-normal">
                  {t} mín
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CURRENTS.map((i) => (
              <tr key={i} className="border-t border-warm-200">
                <th scope="row" className="py-1 text-left font-semibold">
                  {i} A
                </th>
                {MINUTES.map((t) => (
                  <td
                    key={t}
                    className={`py-1 ${i === amps && t === minutes ? 'font-bold text-warm-900' : ''}`}
                  >
                    {seen.has(runId(i, t)) ? formatDecimal(silver(i, t), 2) : '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={SILFRUN.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}
