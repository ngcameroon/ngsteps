import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';

/**
 * Turns scrolling past an element into steps: `current` goes from 0 to the last step and back.
 * For people who ask for reduced motion it is always at the last step.
 */
@Directive({ selector: '[appScrollSteps]', exportAs: 'scrollSteps' })
export class ScrollSteps {
  /** How many steps there are. */
  readonly count = input.required<number>({ alias: 'appScrollSteps' });
  /** Set when the content stays in place (`position: sticky`) while the tall element scrolls. */
  readonly pinned = input(false, { transform: booleanAttribute });

  readonly current = signal(0);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const window = inject(DOCUMENT).defaultView;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (!window) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        this.current.set(this.count() - 1);
        return;
      }
      // Not a host listener: the view only needs checking when the step changes.
      const update = () => this.update(window.innerHeight);
      const options = { passive: true };
      window.addEventListener('scroll', update, options);
      window.addEventListener('resize', update, options);
      destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', update);
        window.removeEventListener('resize', update);
      });
      update();
    });
  }

  private update(viewport: number): void {
    const { top, height } = this.element.getBoundingClientRect();
    const progress = this.pinned()
      ? -top / (height - viewport)
      : // From the top edge coming into view until the bottom edge is past the middle.
        (viewport * 0.8 - top) / (height + viewport * 0.25);
    const step = Math.floor(progress * this.count());
    this.current.set(Math.min(Math.max(step, 0), this.count() - 1));
  }
}
