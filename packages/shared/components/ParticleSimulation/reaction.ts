import type { Particle, ParticleType } from './types';

/**
 * The particles a reaction leaves where two reactants met.
 *
 * Until 2026-12-24 the simulation removed both reactants and put nothing in their place: a
 * reaction's `products` were declared and never read, so A + B → AB made two particles
 * vanish and the count of AB stayed at nought.
 *
 * - **One product** takes the pair's place: it starts at their centre of mass and carries
 *   their summed momentum, so nothing on screen jumps when two particles become one.
 * - **Two products** each take one reactant's place and its momentum (an exchange,
 *   A + B → C + D), in the order the reaction lists them.
 *
 * A product's mass is its type's. Where the type states none, a single product has the
 * mass of both reactants and each of two has the mass of the reactant it replaces, so no
 * mass is made or lost. A product whose type is not declared is left out, as the
 * simulation leaves out a group of an undeclared type. A reaction has two reactants, so a
 * third product would have no place to take: only the first two are read.
 */
export function reactionProducts(
  p1: Particle,
  p2: Particle,
  productIds: readonly string[],
  typeMap: ReadonlyMap<string, ParticleType>,
  nextId: () => string,
  withTrail = false
): Particle[] {
  const make = (
    typeId: string,
    at: { x: number; y: number },
    momentum: { x: number; y: number },
    fallbackMass: number
  ): Particle | null => {
    const type = typeMap.get(typeId);
    if (!type) return null;
    const mass = type.mass || fallbackMass;
    const vx = momentum.x / mass;
    const vy = momentum.y / mass;
    return {
      id: nextId(),
      typeId,
      x: at.x,
      y: at.y,
      vx,
      vy,
      radius: type.radius || 4,
      color: type.color,
      strokeColor: type.strokeColor,
      mass,
      energy: 0.5 * mass * (vx * vx + vy * vy),
      shape: type.shape,
      trail: withTrail ? [] : undefined,
    };
  };

  const ids = productIds.slice(0, 2);
  const made: Array<Particle | null> = [];

  if (ids.length === 1) {
    const total = p1.mass + p2.mass;
    made.push(
      make(
        ids[0],
        {
          x: (p1.mass * p1.x + p2.mass * p2.x) / total,
          y: (p1.mass * p1.y + p2.mass * p2.y) / total,
        },
        { x: p1.mass * p1.vx + p2.mass * p2.vx, y: p1.mass * p1.vy + p2.mass * p2.vy },
        total
      )
    );
  } else {
    [p1, p2].forEach((reactant, i) => {
      if (i >= ids.length) return;
      made.push(
        make(
          ids[i],
          { x: reactant.x, y: reactant.y },
          { x: reactant.mass * reactant.vx, y: reactant.mass * reactant.vy },
          reactant.mass
        )
      );
    });
  }

  return made.filter((p): p is Particle => p !== null);
}
