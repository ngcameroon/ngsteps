import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { Codelab } from '@ngx-codelabs/core';
import { CodelabContent, matchesEnvironment } from '../content/codelab-content';
import { ProgressStore } from '../state/progress-store';
import { StepList } from './step-list';

/**
 * Renders a codelab one step at a time, in a frame that fills the window. To put it inside a
 * smaller area, give that area a height and set `--cl-height: 100%`.
 *
 * Colours and fonts can be overridden with the `--cl-*` custom properties; the defaults
 * follow the page's `color-scheme`.
 */
@Component({
  selector: 'cl-codelab-viewer',
  imports: [CodelabContent, StepList],
  templateUrl: './codelab-viewer.html',
  styleUrl: './codelab-viewer.css',
})
export class CodelabViewer {
  readonly codelab = input.required<Codelab>();
  /**
   * Zero-based position among the visible steps. Out-of-range values are clamped. While
   * undefined, the viewer starts at the saved step, or else at the first one.
   */
  readonly step = model<number>();
  /** Only show steps and content for this environment, e.g. `web`. Shows everything if not set. */
  readonly environment = input<string>();
  /** Folder that the codelab's relative image paths are resolved against. */
  readonly assetBaseUrl = input('');
  /** Remember the current and finished steps in this browser. See {@link ProgressStore}. */
  readonly persistProgress = input(false, { transform: booleanAttribute });
  /** Mark steps as done. Turn it off for a preview, where nobody is taking the codelab. */
  readonly trackProgress = input(true, { transform: booleanAttribute });
  /** The reader pressed Finish on the last step. */
  readonly finished = output();

  private readonly codelabId = computed(() => this.codelab().id);
  private readonly saved = computed(() =>
    this.persistProgress() ? this.progressStore.load(this.codelabId()) : null,
  );

  protected readonly steps = computed(() =>
    this.codelab().steps.filter((step) => matchesEnvironment(step.tags, this.environment())),
  );
  /** The position actually shown: `step` after defaults and clamping. */
  readonly stepIndex = computed(() => {
    const savedIndex = this.steps().findIndex((step) => step.index === this.saved()?.step);
    return Math.max(0, Math.min(this.step() ?? savedIndex, this.steps().length - 1));
  });
  protected readonly currentStep = computed(() => this.steps().at(this.stepIndex()));
  protected readonly nextStep = computed(() => this.steps()[this.stepIndex() + 1]);
  protected readonly isFirst = computed(() => this.stepIndex() === 0);
  protected readonly isLast = computed(() => this.stepIndex() >= this.steps().length - 1);
  protected readonly remainingMinutes = computed(() =>
    this.steps()
      .slice(this.stepIndex())
      .reduce((total, step) => total + step.durationMinutes, 0),
  );

  /** `CodelabStep.index` of every finished step. */
  protected readonly completed = linkedSignal<
    { id: string; steps: readonly number[] },
    ReadonlySet<number>
  >({
    source: () => ({ id: this.codelabId(), steps: this.saved()?.completed ?? [] }),
    computation: (source) => new Set(source.steps),
  });
  protected readonly completedCount = computed(
    () => this.steps().filter((step) => this.completed().has(step.index)).length,
  );

  /** Only matters in the narrow layout, where the step list is hidden until asked for. */
  protected readonly panelOpen = signal(false);

  private readonly injector = inject(Injector);
  private readonly progressStore = inject(ProgressStore);
  private readonly stepTitle = viewChild<ElementRef<HTMLElement>>('stepTitle');
  private readonly lesson = viewChild<ElementRef<HTMLElement>>('lesson');
  private readonly menuButton = viewChild<ElementRef<HTMLElement>>('menuButton');
  private readonly panel = viewChild<unknown, ElementRef<HTMLElement>>('panel', {
    read: ElementRef,
  });

  constructor() {
    // Every step starts at the top, however the reader got there. An edited version of the same
    // codelab, as in a live preview, keeps its place.
    afterRenderEffect(() => {
      this.codelabId();
      this.stepIndex();
      const lesson = this.lesson()?.nativeElement;
      if (lesson) lesson.scrollTop = 0;
    });

    effect(() => {
      const step = this.currentStep();
      if (!this.persistProgress() || !step) return;
      this.progressStore.save(this.codelabId(), {
        step: step.index,
        completed: [...this.completed()],
      });
    });
  }

  protected openPanel(): void {
    this.panelOpen.set(true);
    this.afterRender(() =>
      this.panel()?.nativeElement.querySelector<HTMLElement>('[aria-current]')?.focus(),
    );
  }

  protected closePanel(): void {
    if (!this.panelOpen()) return;
    this.panelOpen.set(false);
    this.menuButton()?.nativeElement.focus();
  }

  /** Closes the panel when the reader tabs or clicks out of it. */
  protected onPanelFocusOut(event: FocusEvent): void {
    const target = event.relatedTarget;
    if (target instanceof Node && !this.panel()?.nativeElement.contains(target)) {
      this.panelOpen.set(false);
    }
  }

  previous(): void {
    if (!this.isFirst()) this.goTo(this.stepIndex() - 1);
  }

  /** Marks the current step as done and moves on. */
  next(): void {
    if (this.isLast()) return;
    this.completeCurrentStep();
    this.goTo(this.stepIndex() + 1);
  }

  goTo(index: number): void {
    this.step.set(index);
    this.panelOpen.set(false);
    // Moves screen readers and keyboard users to the new step.
    this.afterRender(() => this.stepTitle()?.nativeElement.focus({ preventScroll: true }));
  }

  protected finish(): void {
    this.completeCurrentStep();
    this.finished.emit();
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }

  private completeCurrentStep(): void {
    if (!this.trackProgress()) return;
    const step = this.currentStep();
    if (step) this.completed.update((completed) => new Set(completed).add(step.index));
  }
}
