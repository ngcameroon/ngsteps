import { Component, ElementRef, afterRenderEffect, inject, input, output } from '@angular/core';
import type { CodelabStep } from '@ngx-codelabs/core';

/** Every step as a button, in a list that scrolls on its own. */
@Component({
  selector: 'cl-step-list',
  template: `
    <nav aria-label="Steps">
      <ol>
        @for (step of steps(); track step.index; let i = $index) {
          <li>
            <button
              type="button"
              [class.done]="completed().has(step.index)"
              [attr.aria-current]="i === current() ? 'step' : null"
              (click)="selected.emit(i)"
            >
              <span class="marker" aria-hidden="true">
                {{ completed().has(step.index) ? '✓' : i + 1 }}
              </span>
              <span class="title">{{ step.title }}</span>
              @if (step.durationMinutes > 0) {
                <span class="duration">{{ step.durationMinutes }} min</span>
              }
              @if (completed().has(step.index)) {
                <span class="visually-hidden">(done)</span>
              }
            </button>
          </li>
        }
      </ol>
    </nav>
  `,
  styleUrl: './step-list.css',
})
export class StepList {
  readonly steps = input.required<readonly CodelabStep[]>();
  /** Position of the current step in `steps`. */
  readonly current = input.required<number>();
  /** `CodelabStep.index` of every finished step. */
  readonly completed = input.required<ReadonlySet<number>>();
  /** Emits a position in `steps`. */
  readonly selected = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      this.current();
      this.revealCurrent();
    });
  }

  /** Scrolls only this list; `scrollIntoView` could move the page around the viewer too. */
  private revealCurrent(): void {
    const item = this.host.querySelector('[aria-current]')?.getBoundingClientRect();
    if (!item) return;
    const list = this.host.getBoundingClientRect();
    if (item.top >= list.top && item.bottom <= list.bottom) return;
    // Centred, so that the steps before and after it show too.
    this.host.scrollTop += (item.top + item.bottom - list.top - list.bottom) / 2;
  }
}
