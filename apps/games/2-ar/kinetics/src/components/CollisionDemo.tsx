import { useState, useMemo, useRef, useCallback } from 'react';

import {
  ParticleSimulation,
  PHYSICS_PRESETS,
  ballCss,
  useResponsiveSize,
} from '@shared/components';
import type { ParticleType, ReactionConfig } from '@shared/components';

import { COLLISION_SCALE_NOTE, RIGHTLY_TURNED, simulationEnergy } from '../utils/collision-scale';

interface CollisionDemoProps {
  temperature?: number;
  activationEnergy?: number;
  showLabels?: boolean;
  className?: string;
  /** Make the simulation fill its container width */
  responsive?: boolean;
  /**
   * The sentence under the picture that says what it shows. Stig 1 holds it back while a
   * question it answers is open (Siggi, 2026-12-24), so it is the caller's to switch off.
   */
  captions?: boolean;
}

/**
 * CollisionDemo - Interactive visualization of collision theory for kinetics
 *
 * Shows:
 * - Particles moving at speeds based on temperature
 * - Collisions with energy tracking
 * - Successful reactions when energy >= activation energy, on a scale that shows a few a
 *   minute where Stig 1 starts (`utils/collision-scale.ts`)
 * - Color-coded particles (reactants vs products)
 */
export function CollisionDemo({
  temperature = 300,
  activationEnergy = 50,
  showLabels = true,
  className = '',
  responsive = true,
  captions = true,
}: CollisionDemoProps) {
  // `Hvörf` is the product on screen, not a tally kept beside it: the simulation starts
  // over when the temperature or its size changes, and a tally of its own would then count
  // reactions whose product is no longer there.
  const [productCount, setProductCount] = useState(0);
  const [collisionRate, setCollisionRate] = useState(0);
  const collisionCountRef = useRef(0);
  const lastRateUpdateRef = useRef(Date.now());
  const containerRef = useRef<HTMLDivElement>(null);

  // Base dimensions for the simulation
  const baseWidth = 350;
  const baseHeight = 200;
  const aspectRatio = baseWidth / baseHeight;

  // Get responsive dimensions
  const { width: responsiveWidth } = useResponsiveSize(containerRef, {
    aspectRatio,
    maxWidth: 500,
    minWidth: 280,
    minHeight: 160,
  });

  // Use responsive or fixed dimensions
  const containerWidth = responsive ? responsiveWidth : baseWidth;
  const containerHeight = responsive ? Math.round(responsiveWidth / aspectRatio) : baseHeight;

  // Particle types for reactants and products
  const particleTypes: ParticleType[] = useMemo(
    () => [
      {
        id: 'A',
        color: '#f97316', // Orange - reactant A
        radius: 6,
        label: 'A',
        strokeColor: '#c2410c',
        mass: 1,
        shape: 'circle' as const,
      },
      {
        id: 'B',
        color: '#3b82f6', // Blue - reactant B
        radius: 6,
        label: 'B',
        strokeColor: '#1d4ed8',
        mass: 1,
        shape: 'square' as const,
      },
      {
        id: 'AB',
        color: '#22c55e', // Green - product
        radius: 8,
        label: 'AB',
        strokeColor: '#15803d',
        mass: 2,
        shape: 'diamond' as const,
      },
    ],
    []
  );

  // Reaction configuration: A + B → AB
  const reactions: ReactionConfig[] = useMemo(
    () => [
      {
        reactants: ['A', 'B'],
        products: ['AB'],
        activationEnergy: simulationEnergy(activationEnergy),
        probability: RIGHTLY_TURNED,
      },
    ],
    [activationEnergy]
  );

  const handleParticleCounts = useCallback((counts: Record<string, number>) => {
    setProductCount(counts.AB ?? 0);
  }, []);

  // Track collision frequency (collisions per second)
  const handleCollisionCount = useCallback((count: number) => {
    collisionCountRef.current += count;
    const now = Date.now();
    const elapsed = now - lastRateUpdateRef.current;
    if (elapsed >= 1000) {
      setCollisionRate(Math.round(collisionCountRef.current * (1000 / elapsed)));
      collisionCountRef.current = 0;
      lastRateUpdateRef.current = now;
    }
  }, []);

  // Calculate effective activation energy region
  const energyThresholdY = useMemo(() => {
    // Higher activation energy = smaller "hot zone" at top
    const baseHeight = 200;
    const threshold = Math.max(10, Math.min(150, (activationEnergy / 100) * baseHeight));
    return threshold;
  }, [activationEnergy]);

  return (
    <div
      ref={containerRef}
      className={`rounded-xl border border-warm-200 bg-white p-3 sm:p-4 ${className}`}
    >
      {/* The counters wrap under the title on a phone instead of splitting mid-label */}
      <div className="mb-3 flex flex-wrap justify-between items-center gap-x-4 gap-y-1">
        <h3 className="text-warm-800 font-semibold text-sm">Árekstrarhermun</h3>
        <div className="flex gap-4 text-xs">
          {/* A live count, different every run, so scripts/desktop-compare.mjs masks it. The
              number keeps three tabular digits of width, so the count ticking over does not
              shift "Hvörf" beside it and the mask covers the same box in every run. Any wider
              and the counters wrap under the title on desktop. */}
          <span className="text-amber-700 whitespace-nowrap tabular-nums" data-live>
            Árekstrar/sek: <span className="inline-block w-[3ch] text-right">{collisionRate}</span>
          </span>
          <span className="text-green-700 whitespace-nowrap">Hvörf: {productCount}</span>
        </div>
      </div>

      <div className="relative flex justify-center">
        {/* Activation energy region indicator */}
        <div
          className="absolute top-0 left-0 right-0 bg-red-500/10 border-b-2 border-red-500/40 z-10 pointer-events-none"
          style={{ height: `${(energyThresholdY / baseHeight) * 100}%` }}
        >
          {showLabels && (
            <div className="absolute bottom-1 right-2 text-xs font-medium text-red-700">
              Ea = {activationEnergy} kJ/mól
            </div>
          )}
        </div>

        {/* Both sliders start the particles over, so every setting is seen from fifteen of
            each. The simulation does that itself for the temperature; for Ea the key does.
            Without it a student who had let everything react at a low Ea would raise it and
            watch a box with nothing left to react. */}
        <ParticleSimulation
          key={activationEnergy}
          container={{
            width: containerWidth,
            height: containerHeight,
            backgroundColor: '#f4f8fa',
            borderColor: '#9fb4c0',
            borderWidth: 2,
          }}
          particleTypes={particleTypes}
          particles={[
            { typeId: 'A', count: 15 },
            { typeId: 'B', count: 15 },
          ]}
          physics={{
            ...PHYSICS_PRESETS.kinetics,
            speedMultiplier: 1.2,
            enableCollisions: true,
            activationEnergy: simulationEnergy(activationEnergy),
          }}
          reactions={reactions}
          temperature={temperature}
          running={true}
          showLabels={showLabels}
          onCollisionCount={handleCollisionCount}
          onParticleCountChange={handleParticleCounts}
          ariaLabel="Árekstrarhermun: agnir A og B hvarfast í myndefni AB þegar árekstur hefur næga orku (E ≥ Ea)"
        />
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ background: ballCss('#f97316') }} />
          <span className="text-warm-700 font-medium">● Hvarfefni A</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3" style={{ background: ballCss('#3b82f6') }} />
          <span className="text-warm-700 font-medium">■ Hvarfefni B</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div
            className="w-3 h-3"
            style={{
              background: ballCss('#22c55e'),
              clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
            }}
          />
          <span className="text-warm-700 font-medium">◆ Myndefni AB</span>
        </div>
      </div>

      {/* Info text */}
      {captions && (
        <div className="mt-2 text-xs text-warm-600 text-center" data-demo-caption>
          Agnir þurfa næga orku (E ≥ Ea) og rétta stefnu til að hvarfast
        </div>
      )}
      <div className="mt-2 text-xs text-warm-600 text-center">{COLLISION_SCALE_NOTE}</div>
    </div>
  );
}
