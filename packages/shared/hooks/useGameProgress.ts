import { useState, useEffect, useCallback } from 'react';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `null` and arrays are kinds of their own, which `typeof` calls objects. */
const kindOf = (value: unknown) =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;

/**
 * Saved progress a game can open on. A field of another kind than its default takes the
 * default, and so does a lost list or record, which a game reads into and would fall over.
 * Everything else the browser held is kept, fields the defaults do not name included.
 *
 * A lost number, word or yes/no is left out, as it always was: a game may read its absence
 * as progress from an older arrangement (`movedProgress` in Lífræn nafnagift).
 */
export function repairProgress<T>(saved: unknown, defaults: T): T {
  if (!isRecord(defaults)) return kindOf(saved) === kindOf(defaults) ? (saved as T) : defaults;
  if (!isRecord(saved)) return defaults;
  const repaired: Record<string, unknown> = { ...saved };
  for (const [key, fallback] of Object.entries(defaults)) {
    if (fallback === null || fallback === undefined) continue;
    const value = saved[key];
    if (value === undefined) {
      if (typeof fallback === 'object') repaired[key] = fallback;
    } else if (isRecord(fallback)) {
      repaired[key] = repairProgress(value, fallback);
    } else if (kindOf(value) !== kindOf(fallback)) {
      repaired[key] = fallback;
    }
  }
  return repaired as T;
}

/**
 * Generic hook for managing game progress with localStorage persistence.
 * Replaces the repeated loadProgress/saveProgress/getDefaultProgress pattern
 * found in game App.tsx files.
 *
 * @param storageKey - localStorage key for persisting progress
 * @param defaultProgress - default/initial progress state
 * @param legacyKeys - keys a renamed game used to save under. When `storageKey`
 *   holds nothing, the first legacy key that parses is loaded; the save effect
 *   then writes it under `storageKey` and the legacy keys are removed, so a
 *   student's progress survives the rename.
 * @returns progress state with update and reset helpers
 */
export function useGameProgress<T>(
  storageKey: string,
  defaultProgress: T,
  legacyKeys: readonly string[] = []
): {
  progress: T;
  updateProgress: (updates: Partial<T>) => void;
  resetProgress: () => void;
} {
  const [progress, setProgress] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        return repairProgress(JSON.parse(saved), defaultProgress);
      }
    } catch {
      // localStorage may be unavailable — ignore silently
    }
    for (const key of legacyKeys) {
      try {
        const legacy = localStorage.getItem(key);
        if (legacy) return repairProgress(JSON.parse(legacy), defaultProgress);
      } catch {
        // an unreadable legacy key is skipped, like an unreadable current one
      }
    }
    return defaultProgress;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
      // Only once the progress is safely under the new key.
      for (const key of legacyKeys) localStorage.removeItem(key);
    } catch {
      // localStorage may be unavailable — ignore silently
    }
  }, [storageKey, progress, legacyKeys]);

  const updateProgress = useCallback((updates: Partial<T>) => {
    setProgress((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(defaultProgress);
    try {
      localStorage.setItem(storageKey, JSON.stringify(defaultProgress));
    } catch {
      // localStorage may be unavailable — ignore silently
    }
  }, [storageKey, defaultProgress]);

  return { progress, updateProgress, resetProgress };
}
