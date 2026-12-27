import { useMemo } from 'react';

import { GLASS_LINE, ParticleSimulation, PHYSICS_PRESETS } from '@shared/components';
import type { ContainerConfig, ParticleType, PhysicsConfig } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { gasBeforeAfter } from '../utils/reaction-entropy';

/** Particles drawn for a mole of gas. An even number, so that half a mole of O₂ can be drawn. */
const PER_MOLE = 4;

const SIZE = { width: 150, height: 110 };

const GAS: ParticleType[] = [{ id: 'gas', color: '#7c3aed', radius: 5, label: '', mass: 1 }];

const BOX: ContainerConfig = {
  ...SIZE,
  backgroundColor: '#f4f8fa',
  borderColor: GLASS_LINE,
  borderWidth: 2,
};

/**
 * The same speed and the same temperature in both boxes: what differs is how much gas there
 * is, and entropy is not how fast it moves.
 */
const PHYSICS: PhysicsConfig = {
  ...PHYSICS_PRESETS.brownian,
  speedMultiplier: 0.6,
  enableCollisions: true,
  friction: 0,
};

function Box({ name, moles }: { name: string; moles: number }) {
  const particles = useMemo(() => [{ typeId: 'gas', count: moles * PER_MOLE }], [moles]);
  const amount = `${printDecimal(moles)} mól af gasi`;
  return (
    <figure className="flex flex-col items-center">
      <figcaption className="mb-1 text-center text-xs text-warm-700">
        <strong>{name}:</strong> {amount}
      </figcaption>
      <ParticleSimulation
        container={BOX}
        particleTypes={GAS}
        particles={particles}
        physics={PHYSICS}
        temperature={300}
        running={moles > 0}
        ariaLabel={`${name}: ${amount}`}
      />
    </figure>
  );
}

/**
 * The gas of the problem's own reaction, before and after. Nothing is drawn for a reaction
 * with no gas in it.
 *
 * It was one picture for every reaction with ΔS° > 0 and one for every other: the particles of
 * a gas let out of half a box, or drawn into a lump. Beside the melting of ice, or a reaction
 * that makes ammonia, neither was what happens.
 */
export function EntropyVisualization({ reaction }: { reaction: string }) {
  const [before, after] = gasBeforeAfter(reaction);
  if (before + after === 0) return null;
  return (
    <div data-entropy-gas>
      {/* Side by side from sm up; stacked below it, where two boxes beside an arrow would
          shrink each to about two thirds of its size. */}
      <div className="flex flex-col items-center justify-center gap-1 sm:flex-row sm:gap-3">
        <Box name="Fyrir" moles={before} />
        <div className="text-xl font-bold text-warm-500 sm:mt-4" aria-hidden="true">
          <span className="sm:hidden">↓</span>
          <span className="hidden sm:inline">→</span>
        </div>
        <Box name="Eftir" moles={after} />
      </div>
      <p className="mt-1 text-center text-xs text-warm-600">
        Kúlurnar eru gasið, {PER_MOLE} fyrir hvert mól.
      </p>
    </div>
  );
}
