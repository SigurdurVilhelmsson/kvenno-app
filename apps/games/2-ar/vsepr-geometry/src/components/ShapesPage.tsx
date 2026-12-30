import { useEffect, useRef, type KeyboardEvent } from 'react';

import { ActionButton, InfoBox, SectionBar } from '@shared/components';
import { useKept } from '@shared/hooks';
import { revealSpan } from '@shared/utils';

import { SHAPES, type Shape } from '../data/shapes';
import { geometryToMolecule } from '../utils/vseprConverter';
import { ShapeView } from './ShapeView';

/** Arrow keys, Home and End move along the shapes (roving tabindex). */
function stepIndex(key: string, index: number, count: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

const Fact = ({ name, value }: { name: string; value: string | number }) => (
  <div className="flex items-baseline justify-between gap-4 py-1.5 phone:py-1">
    <dt className="text-warm-600">{name}</dt>
    <dd className="text-right font-bold text-warm-800">{value}</dd>
  </div>
);

function Facts({ shape }: { shape: Shape }) {
  return (
    <div>
      <h3 className="text-xl font-bold text-warm-800 phone:text-lg" aria-live="polite">
        {shape.name}
      </h3>
      <p className="text-warm-600">
        Dæmi: {shape.example} ({shape.exampleName})
      </p>
      <p className="mt-2 text-warm-700">{shape.why}</p>
      <dl className="mt-3 divide-y divide-warm-200 rounded-lg border border-warm-200 bg-white px-3 py-1 text-sm">
        <Fact name="Tengisvæði" value={shape.bondingRegions} />
        <Fact name="Ótengd pör" value={shape.lonePairs} />
        <Fact name="Svæði alls" value={shape.bondingRegions + shape.lonePairs} />
        <Fact name="Rúmfræði rafeindapara" value={shape.electronGeometry} />
        <Fact name="Sameindabygging" value={shape.molecularGeometry} />
        <Fact name="Tengihorn" value={shape.bondAngle} />
      </dl>
    </div>
  );
}

interface ShapesPageProps {
  title: string;
  onBack: () => void;
  onStart: () => void;
}

/**
 * The page part 1 opens on: what the theory says, what is counted, and the eight shapes to try,
 * one at a time, each with the picture of its regions pushing each other into place.
 */
export function ShapesPage({ title, onBack, onStart }: ShapesPageProps) {
  const [picked, setPicked] = useKept('ShapesPage.picked', 0);
  const [asked, setAsked] = useKept('ShapesPage.asked', false);
  const shape = SHAPES[picked];
  const pickerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);

  // A picked shape changes the picture below the picker: both on screen together where they
  // fit, else the picture from its top.
  useEffect(() => {
    if (asked) revealSpan(viewRef.current, [pickerRef.current], { anyWidth: true });
  }, [picked, asked]);

  const pick = (index: number) => {
    setPicked(index);
    setAsked(true);
  };
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const to = stepIndex(event.key, index, SHAPES.length);
    if (to === null) return;
    event.preventDefault();
    pick(to);
    pickerRef.current?.querySelectorAll<HTMLButtonElement>('button')[to]?.focus();
  };

  return (
    <div className="max-w-5xl mx-auto lg:max-w-6xl">
      <SectionBar title={title} onBack={onBack} />

      <div className="mb-6 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:mb-3 phone:p-3">
        <h2 className="mb-2 text-2xl font-bold text-warm-800 phone:text-xl">Hvað er VSEPR?</h2>
        <div className="space-y-3 text-warm-700 phone:text-sm">
          <p>
            VSEPR er kenningin um fráhrindingu rafeindapara á gildishvolfi. Skammstöfunin kemur úr
            ensku: Valence Shell Electron Pair Repulsion. Rafeindapörin umhverfis miðatómið hrinda
            hvert öðru frá sér og verða eins langt hvert frá öðru og hægt er. Það ræður lögun
            sameindarinnar.
          </p>
          <p>
            Til að finna lögunina eru <strong>svæði rafeindaþéttleika</strong> á miðatóminu talin.
            Hvert tengi er eitt <strong>tengisvæði</strong>, hvort sem það er eintengi, tvítengi eða
            þrítengi. Hvert ótengt par er líka eitt svæði.
          </p>
        </div>
        <InfoBox kind="remember" className="mt-3">
          <p className="font-semibold">Svæði rafeindaþéttleika = tengisvæði + ótengd pör</p>
          <p className="mt-1">
            <strong>Rúmfræði rafeindapara</strong> segir hvernig öll svæðin raðast.{' '}
            <strong>Sameindabygging</strong> segir aðeins hvar atómin eru. Þær eru eins þegar engin
            ótengd pör eru á miðatóminu.
          </p>
        </InfoBox>
      </div>

      <div className="mb-6 rounded-2xl bg-white p-4 shadow-lg sm:p-6 phone:mb-3 phone:p-3">
        <h2
          id="vsepr-explore-heading"
          className="mb-1 text-2xl font-bold text-warm-800 phone:text-xl"
        >
          Kannaðu lögun sameinda
        </h2>
        <p className="mb-3 text-warm-700 phone:mb-2 phone:text-sm">
          Veldu lögun og sjáðu hvernig svæðin raðast.
        </p>

        <div
          ref={pickerRef}
          role="radiogroup"
          aria-labelledby="vsepr-explore-heading"
          className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4 phone:mb-3 phone:gap-1.5 phone-land:grid-cols-4"
        >
          {SHAPES.map((s, index) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={index === picked}
              tabIndex={index === picked ? 0 : -1}
              onClick={() => pick(index)}
              onKeyDown={(event) => onKey(event, index)}
              className={`min-h-11 rounded-xl border-2 px-2 py-1.5 text-center transition-colors ${
                index === picked
                  ? 'border-kvenno-orange bg-orange-50'
                  : 'border-warm-200 bg-white hover:border-warm-400'
              }`}
            >
              <span className="font-bold text-warm-800 phone:text-sm">{s.name}</span>{' '}
              <span className="whitespace-nowrap text-sm text-warm-600 phone:text-xs">
                {s.example}
              </span>
            </button>
          ))}
        </div>

        <div className="grid items-start gap-6 md:grid-cols-2 phone:gap-3 phone-land:grid-cols-2">
          <div ref={viewRef} className="rounded-xl border border-warm-200 bg-warm-50 p-4 phone:p-2">
            <ShapeView
              shapeId={shape.id}
              formula={shape.example}
              label={`${shape.example}: ${shape.name}. Tengihorn: ${shape.bondAngle}.`}
              molecule={geometryToMolecule({
                id: shape.id,
                example: shape.example,
                exampleName: shape.exampleName,
                bondingPairs: shape.bondingRegions,
                lonePairs: shape.lonePairs,
              })}
            />
          </div>
          <Facts shape={shape} />
        </div>
      </div>

      {/* The questions follow: the one word every teaching page ends in. */}
      <div className="flex">
        <ActionButton onClick={onStart}>Byrja</ActionButton>
      </div>
    </div>
  );
}
