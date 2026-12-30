import { type ReactNode } from 'react';

import {
  ExploreOnward,
  ExplorePage,
  PredictionStep,
  ResultScreen,
  SectionBar,
  Unbroken,
  useExploreOnward,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal, useItemTop, useScreenTop } from '@shared/utils';

import {
  FALL,
  GAPS,
  GAP_A,
  GAP_B,
  GAP_UNNAMED,
  LJOS_SUMMARY,
  LJOS_TITLE,
  SEARCH_GAP,
  UNNAMED,
} from '../data/ljos';
import { colorName, GAP, isSodium, wavelength } from '../engine/ljos';
import { LightPicture } from './LightPicture';

const PAGES = 4;

interface Props {
  onBack: () => void;
  onComplete: () => void;
}

/**
 * Ljós frá örvuðum rafeindum: two predictions on what an excited electron does, the search for
 * the energy difference behind natríum's yellow, and a prediction on a metal without a name.
 */
export function LjosScreen({ onBack, onComplete }: Props) {
  const [page, setPage] = useKept('LjosScreen.page', 0);
  const done = page >= PAGES;
  const cardRef = useItemTop<HTMLDivElement>(page, { gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen title={LJOS_TITLE} onMenu={onBack}>
        {LJOS_SUMMARY}
      </ResultScreen>
    );
  }

  const next = () => {
    if (page === PAGES - 1) onComplete();
    setPage((n) => n + 1);
  };
  return (
    <div className="mx-auto max-w-4xl">
      <SectionBar
        title={LJOS_TITLE}
        onBack={onBack}
        position={{ current: page + 1, total: PAGES }}
      />
      <div ref={cardRef}>
        {page === 0 && (
          <Prediction
            key="fall"
            card={FALL}
            onDone={next}
            picture={(revealed) => (
              <LightPicture
                label={
                  revealed
                    ? 'Rafeindin er komin niður í 3s og gul ljósbylgja fer frá atóminu.'
                    : 'Orkustigin 3s og 3p í natríum. Rafeindin er í 3p, því efra.'
                }
                atoms={[{ gap: GAP_A, names: ['3s', '3p'], state: revealed ? 'light' : 'asked' }]}
              />
            )}
          />
        )}
        {page === 1 && (
          <Prediction
            key="bil"
            card={GAPS}
            onDone={next}
            picture={(revealed) => (
              <LightPicture
                label={
                  revealed
                    ? 'Ljósbylgjan frá B er styttri en ljósbylgjan frá A.'
                    : 'Atóm A með litlum orkumun og gulri ljósbylgju. Atóm B með stærri orkumun og spurt er um ljósið.'
                }
                atoms={[
                  { gap: GAP_A, heading: 'A', state: 'light' },
                  { gap: GAP_B, heading: 'B', state: revealed ? 'light' : 'asked' },
                ]}
              />
            )}
          />
        )}
        {page === 2 && <Search onDone={next} />}
        {page === 3 && (
          <Prediction
            key="annar"
            card={UNNAMED}
            onDone={next}
            picture={(revealed) => (
              <LightPicture
                spectrum
                label={
                  revealed
                    ? 'Blá ljósbylgja fer frá atóminu og merkið á litrófinu er við 462 nm.'
                    : 'Orkustigin í málminum og litrófið frá 400 til 750 nm án merkis.'
                }
                atoms={[{ gap: GAP_UNNAMED, state: revealed ? 'light' : 'asked' }]}
              />
            )}
          />
        )}
      </div>
    </div>
  );
}

function Prediction({
  card,
  picture,
  onDone,
}: {
  card: typeof FALL;
  picture: (revealed: boolean) => ReactNode;
  onDone: () => void;
}) {
  return (
    <PredictionStep
      setup={(revealed) => (
        <>
          <p className="text-sm text-warm-700">
            <Unbroken text={card.setup} />
          </p>
          <div className="mt-2">{picture(revealed)}</div>
        </>
      )}
      question={card.question}
      options={card.options}
      outcome={card.outcome}
      explanation={<Unbroken text={card.explanation} />}
      onDone={onDone}
    >
      {null}
    </PredictionStep>
  );
}

function Search({ onDone }: { onDone: () => void }) {
  const [hundredths, setHundredths] = useKept<number>('Search.hundredths', GAP.start);
  const [found, setFound] = useKept('Search.found', false);
  const { viewRef, boxRef, buttonRef } = useExploreOnward(found, false);
  const gap = hundredths / 100;
  const nm = wavelength(gap);
  const reading = `${formatDecimal(gap, 2)} × 10⁻¹⁹ J`;
  const set = (value: number) => {
    const to = Math.max(GAP.least, Math.min(GAP.most, value));
    setHundredths(to);
    if (isSodium(to)) setFound(true);
  };
  return (
    <ExplorePage
      heading={SEARCH_GAP.heading}
      body={SEARCH_GAP.body}
      view={
        <div ref={viewRef}>
          <LightPicture
            spectrum
            most={GAP.most / 100}
            label={`Orkumunurinn er ${reading}. Ljósið er ${colorName(nm)}, með bylgjulengdina ${Math.round(nm)} nm.`}
            atoms={[{ gap, state: 'light', names: ['3s', '3p'] }]}
          />
        </div>
      }
    >
      <div className="mt-3 phone:mt-2">
        <label htmlFor="orkumunur" className="block text-sm font-semibold text-warm-800">
          Orkumunur: <span className="whitespace-nowrap">{reading}</span>
        </label>
        <div className="mt-1 flex items-center gap-2">
          <Step text="−" name="Minnka orkumuninn" onPress={() => set(hundredths - 1)} />
          <input
            id="orkumunur"
            type="range"
            min={GAP.least}
            max={GAP.most}
            step={1}
            value={hundredths}
            onChange={(event) => set(Number(event.target.value))}
            aria-valuetext={`${reading}, bylgjulengd ${Math.round(nm)} nm, ${colorName(nm)}`}
            className="min-w-0 flex-1 accent-warm-700 pointer-coarse:h-11"
          />
          <Step text="+" name="Auka orkumuninn" onPress={() => set(hundredths + 1)} />
        </div>
        <p className="mt-2 text-warm-800" data-reading>
          Bylgjulengd: <strong className="whitespace-nowrap">{Math.round(nm)} nm</strong>,{' '}
          {colorName(nm)} ljós
        </p>
      </div>
      {found && (
        <ExploreOnward boxRef={boxRef} buttonRef={buttonRef} onNext={onDone}>
          <Unbroken text={SEARCH_GAP.found} />
        </ExploreOnward>
      )}
    </ExplorePage>
  );
}

function Step({ text, name, onPress }: { text: string; name: string; onPress: () => void }) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onPress}
      className="h-11 w-11 shrink-0 rounded-lg border-2 border-warm-300 bg-white text-xl font-bold text-warm-800 hover:border-warm-500"
    >
      {text}
    </button>
  );
}
