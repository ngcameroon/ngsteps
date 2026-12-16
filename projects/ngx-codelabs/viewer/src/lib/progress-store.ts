import { Service } from '@angular/core';

export interface CodelabProgress {
  /** `CodelabStep.index` of the step the reader was on. */
  step: number;
  /** `CodelabStep.index` of every finished step. */
  completed: number[];
}

const KEY_PREFIX = 'ngx-codelabs:progress:';

/**
 * Saves reading progress in `localStorage`, by codelab ID. Provide a subclass to keep it
 * somewhere else. Progress is a convenience, so storage failures are ignored.
 */
@Service()
export class ProgressStore {
  load(codelabId: string): CodelabProgress | null {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(KEY_PREFIX + codelabId) ?? 'null');
      return isProgress(value) ? value : null;
    } catch {
      return null;
    }
  }

  save(codelabId: string, progress: CodelabProgress): void {
    try {
      localStorage.setItem(KEY_PREFIX + codelabId, JSON.stringify(progress));
    } catch {
      // Storage is full, blocked or unavailable.
    }
  }
}

function isProgress(value: unknown): value is CodelabProgress {
  return (
    typeof value === 'object' &&
    value !== null &&
    'step' in value &&
    Number.isInteger(value.step) &&
    'completed' in value &&
    Array.isArray(value.completed) &&
    value.completed.every(Number.isInteger)
  );
}
