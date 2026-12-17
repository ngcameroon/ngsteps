import { isPlatformBrowser } from '@angular/common';
import { Directive, PLATFORM_ID, computed, effect, inject, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CodelabViewer } from '../viewer/codelab-viewer';

/**
 * Keeps the viewer's step in a query parameter, counting from 1: `?step=2`. This makes
 * steps linkable and lets the browser's Back and Forward buttons move between them.
 *
 * ```html
 * <cl-codelab-viewer [codelab]="codelab" stepQueryParam />
 * ```
 */
@Directive({ selector: 'cl-codelab-viewer[stepQueryParam]' })
export class StepQueryParam {
  /** Name of the query parameter. */
  readonly stepQueryParam = input('step', { transform: (name: string) => name || 'step' });

  private readonly viewer = inject(CodelabViewer);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  /** Step number in the URL, or null if it is missing or not a positive whole number. */
  private readonly urlStep = computed(() => {
    const value = this.params().get(this.stepQueryParam());
    return value !== null && /^[1-9]\d*$/.test(value) ? Number(value) : null;
  });

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private lastUrlStep: number | null = null;
  /** Step number this directive is navigating to. */
  private pending: number | null = null;

  constructor() {
    effect(() => {
      const urlStep = this.urlStep();
      this.viewer.stepIndex();
      untracked(() => this.sync(urlStep));
    });
  }

  private sync(urlStep: number | null): void {
    if (urlStep !== this.lastUrlStep) {
      this.lastUrlStep = urlStep;
      // Only follow the URL if somebody else changed it.
      if (urlStep !== null && urlStep !== this.pending) this.viewer.step.set(urlStep - 1);
      this.pending = null;
    }

    // A server would answer with a redirect.
    if (!this.isBrowser) return;
    const target = this.viewer.stepIndex() + 1;
    if (target === urlStep || target === this.pending) return;
    // Filling in or correcting the URL should not add a history entry.
    const isCorrection = urlStep === null || this.viewer.step() !== this.viewer.stepIndex();
    this.pending = target;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [this.stepQueryParam()]: target },
      queryParamsHandling: 'merge',
      preserveFragment: true,
      replaceUrl: isCorrection,
    });
  }
}
