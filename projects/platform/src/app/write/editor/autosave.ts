import { DestroyRef, effect, inject, signal, type Signal } from '@angular/core';

/** How long after the last change to save, and after a failure to try again, in milliseconds. */
const WAIT = 1200;
const RETRY = 5000;

export type SaveState = 'saved' | 'waiting' | 'saving' | 'failed';

/**
 * Saves a value a moment after it stops changing. Call `start` with the value as it was loaded.
 * Must be created in an injection context.
 */
export class Autosave<T> {
  private readonly current = signal<SaveState>('saved');
  readonly state = this.current.asReadonly();

  private saved?: { value: T };
  private timer?: ReturnType<typeof setTimeout>;
  private running?: Promise<void>;

  constructor(
    private readonly value: Signal<T>,
    private readonly save: (value: T) => Promise<void>,
  ) {
    effect(() => {
      const value = this.value();
      if (!this.saved || value === this.saved.value) return;
      this.current.set('waiting');
      this.schedule(WAIT);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  start(value: T): void {
    this.saved = { value };
  }

  /** Saves what is not saved yet. Returns whether everything is saved. */
  async flush(): Promise<boolean> {
    clearTimeout(this.timer);
    // One at a time, so that an older version can never be written over a newer one.
    while (this.running) await this.running;
    if (this.saved && this.value() !== this.saved.value) {
      this.running = this.saveNow();
      await this.running;
    }
    return this.current() !== 'failed';
  }

  private async saveNow(): Promise<void> {
    const value = this.value();
    this.current.set('saving');
    try {
      await this.save(value);
      this.saved = { value };
      // It may have changed again while it was being saved.
      const done = this.value() === value;
      this.current.set(done ? 'saved' : 'waiting');
      if (!done) this.schedule(WAIT);
    } catch {
      this.current.set('failed');
      this.schedule(RETRY);
    } finally {
      this.running = undefined;
    }
  }

  private schedule(delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }
}
