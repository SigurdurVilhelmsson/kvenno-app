import { useEffect, useState } from 'react';

import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';
import { useKept } from '@shared/hooks';
import type { Molecule } from '@shared/types';

import { degrees } from '../data/kanna';
import { bondDepth, type PolarMolecule } from '../utils/dipoles';
import {
  REGION_SHAPES,
  angleBetween,
  regionCount,
  regionsAt,
  runLength,
  type RegionShape,
  type RegionShapeId,
  type Stage,
} from '../utils/regions';
import { MULTIPLE_BONDS, parseFormula } from '../utils/vseprConverter';
import { LONE_PAIR_PAINT, MoleculeDrawing, type AngleMark } from './DipoleViews';

/** The molecule with its atoms on the shape's corners. */
function drawn(shape: RegionShape, formula: string, centralAtom?: string): PolarMolecule {
  const { central, surrounding } = parseFormula(formula, centralAtom);
  const outer = surrounding.flatMap(({ symbol, count }) => Array<string>(count).fill(symbol));
  return {
    id: formula,
    formula,
    shape: shape.view,
    central,
    outer,
    lonePairs: shape.pairs.length,
    bonds: MULTIPLE_BONDS[formula]?.map((type) => (type === 'double' ? 2 : 1)),
    ends: [central, outer[0]],
  };
}

/** The settled shape alone: no angles, no key and nothing to press, for a tile that names it. */
export function RegionPicture({
  shapeId,
  formula,
  label,
}: {
  shapeId: RegionShapeId;
  formula: string;
  label: string;
}) {
  const shape = REGION_SHAPES[shapeId];
  return (
    <MoleculeDrawing
      molecule={drawn(shape, formula)}
      sites={shape.bonds}
      pairSites={shape.pairs}
      label={label}
    />
  );
}

/** What happens in the picture, in words. Two of something are `hvort`, more are `hvert`. */
export function stageText(shape: RegionShape, stage: Stage | 'before'): string {
  const each = regionCount(shape) === 2 ? 'hvort' : 'hvert';
  switch (stage) {
    case 'before':
      return `Ýttu á Spila og sjáðu svæðin hrinda ${each} öðru frá sér.`;
    case 'spread':
      return `Svæðin hrinda ${each} öðru frá sér.`;
    case 'press':
      return shape.pairs.length === 1
        ? 'Ótengda parið tekur meira rými og þrýstir tengjunum saman.'
        : 'Ótengdu pörin taka meira rými og þrýsta tengjunum saman.';
    case 'done':
      return `Nú eru svæðin eins langt ${each} frá öðru og þau komast.`;
  }
}

/** What the signs of the drawing mean: only the ones it uses. */
function Signs({ shape }: { shape: RegionShape }) {
  const depths = new Set(shape.bonds.map(bondDepth));
  if (!depths.has('front') && !depths.has('back') && shape.pairs.length === 0) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-xs text-warm-700">
      {depths.has('front') && (
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 10" width={24} height={10} aria-hidden="true">
            <polygon points="1,5 23,1 23,9" fill="#5c534a" />
          </svg>
          vísar að þér
        </li>
      )}
      {depths.has('back') && (
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 10" width={24} height={10} aria-hidden="true">
            <line
              x1={1}
              y1={5}
              x2={23}
              y2={5}
              stroke="#5c534a"
              strokeWidth={4}
              strokeDasharray="2 3"
            />
          </svg>
          vísar frá þér
        </li>
      )}
      {shape.pairs.length > 0 && (
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 18 14" width={18} height={14} aria-hidden="true">
            <ellipse cx={9} cy={7} rx={8.5} ry={6.5} fill={LONE_PAIR_PAINT} />
            <circle cx={5.5} cy={7} r={1.8} fill="#2e2823" />
            <circle cx={12.5} cy={7} r={1.8} fill="#2e2823" />
          </svg>{' '}
          ótengt par á miðatóminu{' '}
        </li>
      )}
    </ul>
  );
}

interface RegionViewProps {
  shapeId: RegionShapeId;
  formula: string;
  centralAtom?: string;
  /** Print the angles. They are held back while a question asks for one. */
  angles?: boolean;
  /** No button: the picture beside a question that has been answered. */
  still?: boolean;
  /** What a screen reader is told in place of the drawing. */
  label: string;
}

/**
 * A molecule drawn in the shape its regions of electron density give it: a wedge for a bond
 * toward the reader, dashes for one away, the lone pairs and the angles between the bonds.
 * `Spila` lets the student watch the regions push each other into that place.
 */
export function RegionView({
  shapeId,
  formula,
  centralAtom,
  angles = true,
  still = false,
  label,
}: RegionViewProps) {
  const shape = REGION_SHAPES[shapeId];
  // How far a run has come, in ms. Null is a run that has not been set going.
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  // Another shape is another picture: at rest, with its run not yet played.
  const [shown, setShown] = useKept('RegionView.shown', shapeId);
  if (shown !== shapeId) {
    setShown(shapeId);
    setElapsed(null);
    setPlaying(false);
  }

  useEffect(() => {
    if (!playing) return;
    const whole = runLength(REGION_SHAPES[shapeId]);
    let frame = 0;
    let last: number | null = null;
    const step = (now: number) => {
      const passed = last === null ? 0 : now - last;
      last = now;
      setElapsed((was) => {
        const next = (was ?? 0) + passed;
        if (next >= whole) setPlaying(false);
        return Math.min(next, whole);
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, shapeId]);

  const whole = runLength(shape);
  const moment = regionsAt(shape, elapsed ?? whole);
  const stage = elapsed === null ? 'before' : moment.stage;
  const marks: AngleMark[] = angles
    ? shape.angles.map(({ between: [a, b], size, aside }) => ({
        between: [a, b],
        aside,
        // A moving angle is printed in whole degrees.
        label:
          moment.stage === 'done'
            ? size
            : degrees(Math.round(angleBetween(moment.bonds[a], moment.bonds[b]))),
      }))
    : [];

  return (
    <div className="space-y-2 phone:space-y-1.5" data-region-view={shapeId}>
      <div className="flex justify-center" data-live={playing ? '' : undefined}>
        <MoleculeDrawing
          molecule={drawn(shape, formula, centralAtom)}
          sites={moment.bonds}
          pairSites={moment.pairs}
          angle={marks}
          room={
            still ? undefined : [0, 0.25, 0.5, 0.75].map((share) => regionsAt(shape, share * whole))
          }
          label={label}
        />
      </div>
      <Signs shape={shape} />
      {!still && (
        <div className="flex items-center gap-3 phone:gap-2">
          <button
            type="button"
            onClick={() => {
              if (!playing && (elapsed === null || elapsed >= whole)) setElapsed(0);
              setPlaying(!playing);
            }}
            className="min-h-11 w-24 shrink-0 rounded-xl border-2 border-warm-300 bg-white px-3 py-2 font-semibold text-warm-700 transition-colors hover:bg-warm-50"
          >
            {playing ? 'Stöðva' : 'Spila'}
          </button>
          <p aria-live="polite" className="min-h-10 content-center text-sm leading-5 text-warm-700">
            {stageText(shape, stage)}
          </p>
        </div>
      )}
    </div>
  );
}

const CHIP = 'px-4 py-1.5 rounded-lg text-sm font-medium transition-colors pointer-coarse:min-h-11';

/** The drawing, or the same molecule to turn in three dimensions. */
export function ShapeView({
  molecule,
  ...view
}: Omit<RegionViewProps, 'still'> & { molecule: Molecule }) {
  const [solid, setSolid] = useKept('ShapeView.solid', false);
  const chip = (is: boolean, text: string) => (
    <button
      type="button"
      onClick={() => setSolid(is)}
      aria-pressed={solid === is}
      className={`${CHIP} ${
        solid === is ? 'bg-warm-700 text-white' : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
      }`}
    >
      {text}
    </button>
  );
  return (
    <div>
      <div className="mb-3 flex justify-center gap-2 phone:mb-2">
        {chip(false, 'Teikning')}
        {chip(true, 'Lögun í þrívídd')}
      </div>
      {solid ? (
        <div>
          <MoleculeViewer3DLazy
            molecule={molecule}
            style="ball-stick"
            showLabels={true}
            autoRotate={true}
            autoRotateSpeed={1.5}
            height={200}
            width="100%"
            backgroundColor="transparent"
          />
          <p className="mt-2 text-center text-xs text-warm-600">
            Dragðu til að snúa. Klíptu eða skrunaðu til að stækka.
            {molecule.atoms.some((atom) => atom.lonePairs) &&
              ' Ótengdu pörin eru aðeins sýnd á teikningunni.'}
          </p>
        </div>
      ) : (
        <RegionView {...view} />
      )}
    </div>
  );
}
