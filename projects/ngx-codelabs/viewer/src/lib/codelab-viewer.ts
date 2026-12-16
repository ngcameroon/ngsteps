import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import type { Codelab } from '@ngx-codelabs/core';
import { CodelabContent, matchesEnvironment } from './codelab-content';

/**
 * Renders a codelab one step at a time.
 *
 * Colours and fonts can be overridden with the `--cl-*` custom properties; the defaults
 * follow the page's `color-scheme`.
 */
@Component({
  selector: 'cl-codelab-viewer',
  imports: [CodelabContent],
  template: `
    <header>
      <h1>{{ codelab().title }}</h1>
      @if (steps().length > 0) {
        <p>
          Step {{ stepIndex() + 1 }} of {{ steps().length }} · {{ remainingMinutes() }} min
          remaining
        </p>
      }
    </header>
    @if (currentStep(); as step) {
      <section aria-labelledby="cl-step-title">
        <h2 #stepTitle id="cl-step-title" tabindex="-1">{{ step.title }}</h2>
        <cl-codelab-content
          [nodes]="step.content"
          [environment]="environment()"
          [assetBaseUrl]="assetBaseUrl()"
        />
      </section>
      <nav aria-label="Step navigation">
        <button type="button" (click)="previous()" [disabled]="isFirst()">Back</button>
        <button type="button" class="primary" (click)="next()" [disabled]="isLast()">Next</button>
      </nav>
    } @else {
      <p>This codelab has no steps.</p>
    }
  `,
  styleUrl: './codelab-viewer.css',
})
export class CodelabViewer {
  readonly codelab = input.required<Codelab>();
  /** Zero-based position among the visible steps. Out-of-range values are clamped. */
  readonly step = model(0);
  /** Only show steps and content for this environment, e.g. `web`. Shows everything if not set. */
  readonly environment = input<string>();
  /** Folder that the codelab's relative image paths are resolved against. */
  readonly assetBaseUrl = input('');

  protected readonly steps = computed(() =>
    this.codelab().steps.filter((step) => matchesEnvironment(step.tags, this.environment())),
  );
  protected readonly stepIndex = computed(() =>
    Math.max(0, Math.min(this.step(), this.steps().length - 1)),
  );
  protected readonly currentStep = computed(() => this.steps().at(this.stepIndex()));
  protected readonly isFirst = computed(() => this.stepIndex() === 0);
  protected readonly isLast = computed(() => this.stepIndex() >= this.steps().length - 1);
  protected readonly remainingMinutes = computed(() =>
    this.steps()
      .slice(this.stepIndex())
      .reduce((total, step) => total + step.durationMinutes, 0),
  );

  private readonly injector = inject(Injector);
  private readonly stepTitle = viewChild<ElementRef<HTMLElement>>('stepTitle');

  previous(): void {
    if (!this.isFirst()) this.goTo(this.stepIndex() - 1);
  }

  next(): void {
    if (!this.isLast()) this.goTo(this.stepIndex() + 1);
  }

  private goTo(index: number): void {
    this.step.set(index);
    // Announces the new step and scrolls back to its start.
    afterNextRender(() => this.stepTitle()?.nativeElement.focus(), { injector: this.injector });
  }
}
