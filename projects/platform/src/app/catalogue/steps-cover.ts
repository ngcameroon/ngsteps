import { Component, computed, input } from '@angular/core';

/**
 * A codelab's cover: one stair for each step, as wide as the step is long. The stairs get darker
 * towards the finish.
 */
@Component({
  selector: 'app-steps-cover',
  host: { 'aria-hidden': 'true', class: 'squared-paper' },
  template: `
    @for (stair of stairs(); track $index) {
      <div
        class="stair"
        [style.flex-grow]="stair.minutes"
        [style.height.%]="stair.height"
        [style.--shade.%]="stair.shade"
      ></div>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: end;
      overflow: clip;
    }

    .stair {
      flex-basis: 0;
      border-block-start: 2px solid var(--primary);
      background: color-mix(in oklab, var(--primary) var(--shade), var(--muted));
    }
  `,
})
export class StepsCover {
  /** Minutes of each step. */
  readonly minutes = input.required<readonly number[]>();

  protected readonly stairs = computed(() => {
    const last = Math.max(this.minutes().length - 1, 1);
    return this.minutes().map((minutes, i) => ({
      minutes,
      // From 14% to 66%, which leaves room for the time above the first stairs.
      height: 14 + (52 * i) / last,
      // Slowly at first, so that only the end is dark.
      shade: 100 * (i / last) ** 1.6,
    }));
  });
}
