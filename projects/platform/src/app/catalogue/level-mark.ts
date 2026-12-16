import { Component, computed, input } from '@angular/core';
import { LEVELS, LEVEL_LABELS, type Level } from './codelab-summary';

/** The level in words, with one, two or three filled steps. */
@Component({
  selector: 'app-level-mark',
  host: { class: 'inline-flex items-center gap-2 font-semibold' },
  template: `
    <svg viewBox="0 0 18 14" class="h-3.5 w-4.5" aria-hidden="true">
      @for (step of steps; track step) {
        <rect
          [attr.x]="step * 6 + 0.5"
          [attr.y]="9.5 - step * 4"
          width="5"
          [attr.height]="4 + step * 4"
          stroke="currentColor"
          [attr.fill]="step <= filled() ? 'currentColor' : 'none'"
        />
      }
    </svg>
    {{ label() }}
  `,
})
export class LevelMark {
  readonly level = input.required<Level>();
  protected readonly steps = LEVELS.map((_, i) => i);
  protected readonly filled = computed(() => LEVELS.indexOf(this.level()));
  protected readonly label = computed(() => LEVEL_LABELS[this.level()]);
}
