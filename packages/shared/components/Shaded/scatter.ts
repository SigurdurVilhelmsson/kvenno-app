/**
 * Places for the particles of a picture that stands still. Each new place is the one of many
 * tried that lies farthest from those before it, so the first few are spread through the glass
 * as well as all of them are, and a count can grow or shrink without the rest moving. The same
 * call always gives the same places.
 */

export interface Place {
  x: number;
  y: number;
  /** Degrees, for a molecule that lies any way round. */
  turn: number;
}

export interface Region {
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Whether a place is inside, for a region that is not a box: a conical flask. */
  inside?: (x: number, y: number) => boolean;
}

export function scatter(count: number, region: Region, seed = 1, taken: Place[] = []): Place[] {
  let s = seed >>> 0 || 1;
  const random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const places: Place[] = [];
  const near = (x: number, y: number) => {
    let least = Infinity;
    for (const p of [...taken, ...places]) {
      least = Math.min(least, (p.x - x) ** 2 + (p.y - y) ** 2);
    }
    return least;
  };
  for (let i = 0; i < count; i++) {
    let best: Place | null = null;
    let far = -1;
    // More are tried as the glass fills, since the room left between the particles shrinks.
    for (let tried = 0; tried < 60 + 12 * i; tried++) {
      const x = region.left + random() * (region.right - region.left);
      const y = region.top + random() * (region.bottom - region.top);
      if (region.inside && !region.inside(x, y)) continue;
      const d = near(x, y);
      if (d > far) {
        far = d;
        best = { x, y, turn: Math.round(random() * 360) };
      }
    }
    if (best) {
      places.push({
        x: Math.round(best.x * 10) / 10,
        y: Math.round(best.y * 10) / 10,
        turn: best.turn,
      });
    }
  }
  return places;
}
