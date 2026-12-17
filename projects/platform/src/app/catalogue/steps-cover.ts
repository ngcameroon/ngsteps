import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-steps-cover',
  host: { 'aria-hidden': 'true', class: 'squared-paper' },
  template: `
    @for (stair of stairs(); track $index) {
      <div
        class="stair"
        [class.unfinished]="stair.unfinished"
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

    .unfinished {
      border: 2px dashed var(--muted-foreground);
      border-block-end: 0;
      background: none;
    }
  `,
})
export class StepsCover {
  readonly minutes = input.required<readonly number[]>();
  // Positions of the steps that are not written yet. They are only outlines.
  readonly unfinished = input<readonly number[]>([]);

  protected readonly stairs = computed(() => {
    const last = Math.max(this.minutes().length - 1, 1);
    return this.minutes().map((minutes, i) => ({
      // A step without a time still needs to be seen.
      minutes: Math.max(minutes, 1),
      unfinished: this.unfinished().includes(i),
      // From 14% to 66%, which leaves room for the time above the first stairs.
      height: 14 + (52 * i) / last,
      // Slowly at first, so that only the end is dark.
      shade: 100 * (i / last) ** 1.6,
    }));
  });
}
