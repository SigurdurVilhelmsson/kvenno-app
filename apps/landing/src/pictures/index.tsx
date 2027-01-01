import type { ComponentType } from 'react';

import { Sheet, type Ground } from './bench';
import * as year1 from './year1';
import * as year2 from './year2';
import * as year3 from './year3';
import * as organic from './year3organic';

export type { Ground } from './bench';

/** The ground each year's pictures stand on: the colour the year's games have behind them. */
export const GROUNDS = {
  '1-ar': { wall: '#fff0e0', bench: '#fcdfc2' },
  '2-ar': { wall: '#dff4f0', bench: '#bfe5de' },
  '3-ar': { wall: '#ece8fb', bench: '#d8d1f4' },
} satisfies Record<string, Ground>;

/** One picture for each game, by its slug. `flat` where nothing in it stands on a bench. */
const PICTURES: Record<string, { Drawing: ComponentType; flat?: boolean }> = {
  'dimensional-analysis': { Drawing: year1.Ruler },
  lotukerfid: { Drawing: year1.Table, flat: true },
  nafnakerfid: { Drawing: year1.Ions, flat: true },
  'stilla-efnajofnur': { Drawing: year1.Scales },
  molmassi: { Drawing: year1.Mole },
  reynsluformulur: { Drawing: year1.Crucible },
  takmarkandi: { Drawing: year1.Strip },
  utfellingarhvorf: { Drawing: year1.Precipitates },
  lausnir: { Drawing: year1.Dilution },
  einingakedjan: { Drawing: year1.Chain, flat: true },
  'upprifjun-mol': { Drawing: year1.Review, flat: true },
  'hess-law': { Drawing: year2.Routes, flat: true },
  'organic-nomenclature': { Drawing: year2.CarbonChain, flat: true },
  kinetics: { Drawing: year2.Watch, flat: true },
  rafeindabygging: { Drawing: year2.Orbitals, flat: true },
  'redox-reactions': { Drawing: year2.Cell },
  'lewis-structures': { Drawing: year2.LewisSheet, flat: true },
  'vsepr-geometry': { Drawing: year2.Tetrahedron, flat: true },
  'intermolecular-forces': { Drawing: year2.WaterBonds, flat: true },
  'upprifjun-orka': { Drawing: year2.Review, flat: true },
  'upprifjun-efni': { Drawing: year2.Review, flat: true },
  'upprifjun-jafnvaegi': { Drawing: year2.Review, flat: true },
  'upprifjun-rafefni': { Drawing: year2.Review, flat: true },
  'upprifjun-lifraen': { Drawing: year2.Review, flat: true },
  'gas-law-challenge': { Drawing: year3.Piston },
  jafnvaegisfasti: { Drawing: year3.Fraction, flat: true },
  'equilibrium-shifter': { Drawing: year3.Shifted },
  syrufastinn: { Drawing: year3.WeakAcid },
  'buffer-recipe-creator': { Drawing: year3.Buffer },
  'ph-titration': { Drawing: year3.Titration },
  leysnijafnvaegi: { Drawing: year3.Dissolving },
  'thermodynamics-predictor': { Drawing: year3.Melting },
  'lotubundnir-eiginleikar': { Drawing: year3.AtomSizes, flat: true },
  galvaniker: { Drawing: year3.Cell },
  rafgreining: { Drawing: year3.Plating },
  kjarnahvorf: { Drawing: year3.AlphaDecay },
  helmingunartimi: { Drawing: year3.Halving },
  kjarnorka: { Drawing: year3.Fission, flat: true },
  'lifraen-efnahvorf': { Drawing: organic.Substitution, flat: true },
  hendni: { Drawing: organic.MirrorImages, flat: true },
  sykrur: { Drawing: organic.SugarRings, flat: true },
  fituefni: { Drawing: organic.Membrane, flat: true },
  protein: { Drawing: organic.FoldedChain, flat: true },
};

export const pictured = Object.keys(PICTURES);

/** The picture on a game's tile. */
export function GamePicture({
  slug,
  ground,
  className,
}: {
  slug: string;
  ground: Ground;
  className?: string;
}) {
  const picture = PICTURES[slug];
  if (!picture) return null;
  const { Drawing, flat } = picture;
  return (
    <Sheet ground={ground} standing={!flat} className={className}>
      <Drawing />
    </Sheet>
  );
}

const SHELF_WIDTH = 360;

/** Two of a year's pictures on one bench, for the panel that opens the year. */
const SHELVES = {
  '1-ar': [
    { Drawing: year1.Mole, x: -38 },
    { Drawing: year1.Precipitates, x: 138 },
  ],
  '2-ar': [
    { Drawing: year2.Cell, x: -12 },
    { Drawing: year2.Tetrahedron, x: 162 },
  ],
  '3-ar': [
    { Drawing: year3.Titration, x: -26 },
    { Drawing: year3.Piston, x: 128 },
  ],
} as const;

export function YearPicture({
  year,
  className,
}: {
  year: keyof typeof SHELVES;
  className?: string;
}) {
  return (
    <Sheet ground={GROUNDS[year]} width={SHELF_WIDTH} className={className}>
      {SHELVES[year].map(({ Drawing, x }, i) => (
        <g key={i} transform={`translate(${x} 0)`}>
          <Drawing />
        </g>
      ))}
    </Sheet>
  );
}
