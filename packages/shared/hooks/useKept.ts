import {
  useEffect,
  useRef,
  useState,
  type DependencyList,
  type Dispatch,
  type SetStateAction,
} from 'react';

import { keptValue, registerKept } from '../utils/keptRun';

/**
 * `useState` for anything a student has done in a section, or that was drawn for them: it is still
 * there after a reload (`utils/keptRun.ts`). The name is the component's and the state's own,
 * `Level2.problems`. Leave `useState` for what only moves on screen: an animation, a hover.
 *
 * What it holds must be plain data. A value taken from a list comes back as a copy of it, so
 * compare by id and never with `===`.
 */
export function useKept<T>(name: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const kept = keptValue<T>(name);
    if (kept) return kept.value;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  useRegistered(name, value);
  return [value, setValue];
}

/**
 * `useMemo` for something drawn by chance, an order of options: it comes back as it was drawn.
 * What is kept is the chance itself, the numbers `Math.random` gave, and the draw is made again
 * with them. So the drawn value can hold anything, a label with markup in it too, and an item
 * from a list is still that item. `draw` may depend on nothing but `deps` and chance.
 */
export function useKeptMemo<T>(name: string, draw: () => T, deps: DependencyList): T {
  const held = useRef<{ deps: DependencyList; value: T; chance: number[] } | null>(null);
  if (held.current === null) {
    held.current = { deps, ...drawWith(draw, keptValue<number[]>(name)?.value) };
  } else if (deps.some((dep, i) => !Object.is(dep, held.current?.deps[i]))) {
    held.current = { deps, ...drawWith(draw) };
  }
  useRegistered(name, held.current.chance);
  return held.current.value;
}

/** Draw, and note every random number the draw took. Given such a note, draw the same again. */
function drawWith<T>(draw: () => T, again: readonly number[] = []): { value: T; chance: number[] } {
  const chance: number[] = [];
  const { random } = Math;
  Math.random = () => {
    const next = again[chance.length] ?? random();
    chance.push(next);
    return next;
  };
  try {
    return { value: draw(), chance };
  } finally {
    Math.random = random;
  }
}

function useRegistered(name: string, value: unknown): void {
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => registerKept(name, () => latest.current), [name]);
}
