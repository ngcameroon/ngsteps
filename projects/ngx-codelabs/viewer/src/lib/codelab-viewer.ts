import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { Codelab } from '@ngx-codelabs/core';

/**
 * Renders a codelab one step at a time.
 *
 * Skeleton only: step navigation state is in place; content rendering,
 * the step drawer, routing sync and theming come next.
 */
@Component({
  selector: 'cl-codelab-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>{{ codelab().title }}</h1>
      <p>{{ remainingMinutes() }} min remaining · step {{ stepIndex() + 1 }} of {{ codelab().steps.length }}</p>
    </header>
    @if (currentStep(); as step) {
      <section [attr.aria-label]="step.title">
        <h2>{{ step.title }}</h2>
      </section>
    }
    <nav aria-label="Step navigation">
      <button type="button" (click)="previous()" [disabled]="isFirst()">Back</button>
      <button type="button" (click)="next()" [disabled]="isLast()">Next</button>
    </nav>
  `,
})
export class CodelabViewer {
  readonly codelab = input.required<Codelab>();

  protected readonly stepIndex = signal(0);

  protected readonly currentStep = computed(() => this.codelab().steps[this.stepIndex()]);
  protected readonly isFirst = computed(() => this.stepIndex() === 0);
  protected readonly isLast = computed(() => this.stepIndex() >= this.codelab().steps.length - 1);
  protected readonly remainingMinutes = computed(() =>
    this.codelab()
      .steps.slice(this.stepIndex())
      .reduce((total, step) => total + step.durationMinutes, 0),
  );

  previous(): void {
    if (!this.isFirst()) this.stepIndex.update((i) => i - 1);
  }

  next(): void {
    if (!this.isLast()) this.stepIndex.update((i) => i + 1);
  }
}
